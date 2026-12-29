import {
	isFinanceMediaSource,
	type FinanceMediaData,
	type FinanceMediaItem,
	type FinanceMediaSource,
} from '../shared/financeMedia';

const MAX_ITEMS = 500;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ASIDE_FINANCE_MEDIA_URL = 'https://aside.kkertin1214.workers.dev/api/internal/finance-media';
// One list fetch, one R2 head, one Aside image fetch and one R2 put per item
// plus the D1 batch stay under the Workers Free limit of 50 subrequests.
export const FINANCE_MEDIA_SYNC_MAX_BATCH = 15;

type SyncedFinanceMedia = {
	id: string;
	source: FinanceMediaSource;
	objectKey: string;
	fileName: string;
	contentType: string;
	byteSize: number;
	width: number;
	height: number;
	occurredAt: string;
};

type FinanceMediaRow = {
	source: FinanceMediaSource;
	image_id: string;
	object_key: string;
	file_name: string;
	content_type: string;
	byte_size: number;
	width: number;
	height: number;
	occurred_at: string;
	synced_at: string;
};

function sharedToken(env: Pick<Env, 'ASIDE_SYNC_SECRET'>) {
	return typeof env.ASIDE_SYNC_SECRET === 'string' ? env.ASIDE_SYNC_SECRET.trim() : '';
}

function extensionFor(contentType: string) {
	if (contentType === 'image/webp') return 'webp';
	if (contentType === 'image/png') return 'png';
	if (contentType === 'image/jpeg') return 'jpg';
	return null;
}

/**
 * Validates the curated Aside rows before they are copied into the blog's D1.
 * The blog never resolves images or metadata from Aside at browser request time.
 */
export function parseAsideFinanceMedia(payload: unknown): SyncedFinanceMedia[] {
	if (!payload || typeof payload !== 'object') throw new Error('The media bridge returned no data.');
	const rawItems = (payload as { items?: unknown }).items;
	if (!Array.isArray(rawItems) || rawItems.length > MAX_ITEMS) throw new Error('The media bridge returned an invalid list.');
	const items: SyncedFinanceMedia[] = [];
	const seen = new Set<string>();
	for (const raw of rawItems) {
		if (!raw || typeof raw !== 'object') continue;
		const item = raw as Record<string, unknown>;
		const id = typeof item.id === 'string' ? item.id : '';
		const source = typeof item.source === 'string' ? item.source : '';
		if (!/^[A-Za-z0-9_-]{1,80}$/u.test(id) || !isFinanceMediaSource(source)) continue;
		const contentType = typeof item.contentType === 'string' ? item.contentType : '';
		const extension = extensionFor(contentType);
		if (!extension) continue;
		const width = Number(item.width);
		const height = Number(item.height);
		const byteSize = Number(item.byteSize);
		const occurredAt = typeof item.occurredAt === 'string' ? item.occurredAt : '';
		const occurredTime = Date.parse(occurredAt);
		if (!Number.isInteger(width) || width <= 0 || width > 20_000 || !Number.isInteger(height) || height <= 0 || height > 20_000) continue;
		if (!Number.isInteger(byteSize) || byteSize <= 0 || byteSize > MAX_IMAGE_BYTES) continue;
		if (!Number.isFinite(occurredTime) || occurredTime <= 0) continue;
		const identity = `${source}:${id}`;
		if (seen.has(identity)) continue;
		seen.add(identity);
		items.push({
			id,
			source,
			objectKey: `finance/${source}/${id}.${extension}`,
			fileName: typeof item.fileName === 'string' ? item.fileName.slice(0, 255) : '',
			contentType,
			byteSize,
			width,
			height,
			occurredAt: new Date(occurredTime).toISOString(),
		});
	}
	return items;
}

async function readAsideList(env: Pick<Env, 'ASIDE' | 'ASIDE_SYNC_SECRET'>) {
	const token = sharedToken(env);
	if (!token) throw new Error('The media bridge is not configured.');
	const response = await env.ASIDE.fetch(new Request(ASIDE_FINANCE_MEDIA_URL, {
		headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
		signal: AbortSignal.timeout(20_000),
	}));
	if (!response.ok) throw new Error(`The media bridge responded with ${response.status}.`);
	return parseAsideFinanceMedia(await response.json<unknown>());
}

async function copyAsideImage(env: Pick<Env, 'ASIDE' | 'ASIDE_SYNC_SECRET' | 'MEDIA'>, item: SyncedFinanceMedia): Promise<number> {
	const token = sharedToken(env);
	if (!token) throw new Error('The media bridge is not configured.');
	const response = await env.ASIDE.fetch(new Request(
		`${ASIDE_FINANCE_MEDIA_URL}/${item.source}/${encodeURIComponent(item.id)}`,
		{
			headers: { Accept: 'image/*', Authorization: `Bearer ${token}` },
			signal: AbortSignal.timeout(20_000),
		},
	));
	if (!response.ok) throw new Error(`The media bridge responded with ${response.status} for ${item.id}.`);
	const contentType = response.headers.get('Content-Type') ?? '';
	if (contentType !== item.contentType) throw new Error(`The media bridge returned an unexpected content type for ${item.id}.`);
	const bytes = await response.arrayBuffer();
	if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) throw new Error('The media bridge returned an invalid image size.');
	if (bytes.byteLength !== item.byteSize) throw new Error(`The media bridge returned an unexpected size for ${item.id}.`);
	await env.MEDIA.put(item.objectKey, bytes, { httpMetadata: { contentType } });
	return bytes.byteLength;
}

/**
 * Public API: reads only the blog's own D1 snapshot and serves URLs from the
 * blog's own R2 bucket. It never calls Aside.
 */
export async function loadFinanceMedia(env: Pick<Env, 'DB'>): Promise<FinanceMediaData> {
	const result = await env.DB.prepare(`
		SELECT source, image_id, object_key, file_name, width, height, occurred_at
		FROM finance_media
		ORDER BY occurred_at DESC, source, image_id
	`).all<Pick<FinanceMediaRow, 'source' | 'image_id' | 'object_key' | 'file_name' | 'width' | 'height' | 'occurred_at'>>();
	const items: FinanceMediaItem[] = result.results.map((row) => ({
		id: row.image_id,
		source: row.source,
		url: `/media/${row.object_key}`,
		fileName: row.file_name,
		width: row.width,
		height: row.height,
		occurredAt: row.occurred_at,
	}));
	return {
		items,
		total: items.length,
		fetchedAt: new Date().toISOString(),
		source: 'Aside',
	};
}

/**
 * Sync endpoint worker: copy a bounded slice of the Aside allowlist into the
 * blog's D1 and R2. A local script repeats with the returned nextOffset until
 * complete; the public API is independent of this operation.
 */
export async function syncFinanceMedia(env: Pick<Env, 'ASIDE' | 'ASIDE_SYNC_SECRET' | 'DB' | 'MEDIA'>, offset: number, limit: number) {
	if (!Number.isInteger(offset) || offset < 0) throw new Error('offset must be a non-negative integer.');
	if (!Number.isInteger(limit) || limit < 1 || limit > FINANCE_MEDIA_SYNC_MAX_BATCH) {
		throw new Error(`limit must be between 1 and ${FINANCE_MEDIA_SYNC_MAX_BATCH}.`);
	}
	const allItems = await readAsideList(env);
	const batch = allItems.slice(offset, offset + limit);
	const syncedAt = new Date().toISOString();
	const statements: D1PreparedStatement[] = [];
	let copied = 0;
	let skipped = 0;
	for (const item of batch) {
		const existing = await env.MEDIA.head(item.objectKey);
		let byteSize: number;
		if (existing && existing.size === item.byteSize && existing.httpMetadata?.contentType === item.contentType) {
			byteSize = existing.size;
			skipped += 1;
		} else {
			byteSize = await copyAsideImage(env, item);
			copied += 1;
		}
		statements.push(env.DB.prepare(`
			INSERT INTO finance_media
				(source, image_id, object_key, file_name, content_type, byte_size, width, height, occurred_at, synced_at)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			ON CONFLICT(source, image_id) DO UPDATE SET
				object_key = excluded.object_key,
				file_name = excluded.file_name,
				content_type = excluded.content_type,
				byte_size = excluded.byte_size,
				width = excluded.width,
				height = excluded.height,
				occurred_at = excluded.occurred_at,
				synced_at = excluded.synced_at
		`).bind(
			item.source, item.id, item.objectKey, item.fileName, item.contentType, byteSize,
			item.width, item.height, item.occurredAt, syncedAt,
		));
	}
	if (statements.length > 0) await env.DB.batch(statements);

	let removed = 0;
	const complete = offset + batch.length >= allItems.length;
	if (complete) {
		const expected = new Set(allItems.map((item) => `${item.source}:${item.id}`));
		const current = await env.DB.prepare('SELECT source, image_id, object_key FROM finance_media')
			.all<Pick<FinanceMediaRow, 'source' | 'image_id' | 'object_key'>>();
		const stale = current.results.filter((row) => !expected.has(`${row.source}:${row.image_id}`));
		if (stale.length > 0) {
			await env.DB.batch(stale.map((row) => env.DB.prepare(
				'DELETE FROM finance_media WHERE source = ? AND image_id = ?',
			).bind(row.source, row.image_id)));
			for (const row of stale) await env.MEDIA.delete(row.object_key);
			removed = stale.length;
		}
	}
	return {
		batch: batch.length,
		copied,
		skipped,
		removed,
		total: allItems.length,
		offset,
		nextOffset: complete ? null : offset + batch.length,
		complete,
		syncedAt,
	};
}
