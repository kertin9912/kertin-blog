import {
	isFinanceMediaSource,
	type FinanceMediaData,
	type FinanceMediaItem,
} from '../shared/financeMedia';
import { loadCachedResource } from './resourceCache';

const CACHE_SECONDS = 10 * 60;
const MAX_ITEMS = 500;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ASIDE_INTERNAL_URL = 'https://aside.kkertin1214.workers.dev/api/internal/finance-media';

function sharedToken(env: Pick<Env, 'ASIDE_SYNC_SECRET'>) {
	return typeof env.ASIDE_SYNC_SECRET === 'string' ? env.ASIDE_SYNC_SECRET.trim() : '';
}

function extensionFor(contentType: string) {
	if (contentType === 'image/webp') return 'webp';
	if (contentType === 'image/png') return 'png';
	if (contentType === 'image/jpeg') return 'jpg';
	return null;
}

function normalizeItems(payload: unknown): FinanceMediaItem[] {
	if (!payload || typeof payload !== 'object') throw new Error('The media bridge returned no data.');
	const rawItems = (payload as { items?: unknown }).items;
	if (!Array.isArray(rawItems) || rawItems.length > MAX_ITEMS) throw new Error('The media bridge returned an invalid list.');
	const items: FinanceMediaItem[] = [];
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
		const occurredAt = typeof item.occurredAt === 'string' ? item.occurredAt : '';
		const occurredTime = Date.parse(occurredAt);
		if (!Number.isInteger(width) || width <= 0 || width > 20_000 || !Number.isInteger(height) || height <= 0 || height > 20_000) continue;
		if (!Number.isFinite(occurredTime) || occurredTime <= 0) continue;
		const identity = `${source}:${id}`;
		if (seen.has(identity)) continue;
		seen.add(identity);
		items.push({
			id,
			source,
			url: `/media/finance/${source}/${id}.${extension}`,
			fileName: typeof item.fileName === 'string' ? item.fileName.slice(0, 255) : '',
			width,
			height,
			occurredAt: new Date(occurredTime).toISOString(),
		});
	}
	return items;
}

export async function loadFinanceMedia(env: Pick<Env, 'ASIDE' | 'ASIDE_SYNC_SECRET'>): Promise<FinanceMediaData> {
	return loadCachedResource<FinanceMediaData>('finance-media/v1', CACHE_SECONDS, async () => {
		const token = sharedToken(env);
		if (!token) throw new Error('The media bridge is not configured.');
		const response = await env.ASIDE.fetch(new Request(ASIDE_INTERNAL_URL, {
			headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
			signal: AbortSignal.timeout(20_000),
		}));
		if (!response.ok) throw new Error(`The media bridge responded with ${response.status}.`);
		const items = normalizeItems(await response.json<unknown>());
		return {
			items,
			total: items.length,
			fetchedAt: new Date().toISOString(),
			source: 'Aside',
		};
	});
}

/**
 * Copies a selected Aside image into the blog's own R2 bucket on first request.
 * The manifest only exposes reviewed finance images, and the bridge re-checks
 * the allowlist before streaming the original.
 */
export async function syncFinanceMediaImage(env: Pick<Env, 'ASIDE' | 'ASIDE_SYNC_SECRET' | 'MEDIA'>, key: string) {
	const match = /^finance\/(gallery|post)\/([A-Za-z0-9_-]{1,80})\.(?:webp|png|jpe?g)$/u.exec(key);
	if (!match) return null;
	const source = match[1];
	const id = match[2];
	if (!source || !id) return null;
	const token = sharedToken(env);
	if (!token) throw new Error('The media bridge is not configured.');
	const response = await env.ASIDE.fetch(new Request(
		`${ASIDE_INTERNAL_URL}/${source}/${encodeURIComponent(id)}`,
		{
			headers: { Accept: 'image/*', Authorization: `Bearer ${token}` },
			signal: AbortSignal.timeout(20_000),
		},
	));
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`The media bridge responded with ${response.status}.`);
	const contentType = response.headers.get('Content-Type') ?? '';
	if (!extensionFor(contentType)) throw new Error('The media bridge returned an unsupported image.');
	const bytes = await response.arrayBuffer();
	if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) throw new Error('The media bridge returned an invalid image size.');
	await env.MEDIA.put(key, bytes, { httpMetadata: { contentType } });
	return env.MEDIA.get(key);
}
