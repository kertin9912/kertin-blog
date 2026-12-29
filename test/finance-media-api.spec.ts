import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/server/index';
import { parseAsideFinanceMedia } from '../src/server/financeMedia';

const env = { ASIDE_SYNC_SECRET: 'test-secret' } as unknown as Env;
const LIST_URL = 'https://aside.kkertin1214.workers.dev/api/internal/finance-media';
const IMAGE_BYTES: Record<string, ArrayBuffer> = {
	'img-gallery': new Uint8Array([9, 8, 7, 6]).buffer,
	'img-post': new Uint8Array([5, 4, 3, 2, 1]).buffer,
};
const IMAGE_KEYS: Record<string, string> = {
	'img-gallery': 'finance/gallery/img-gallery.webp',
	'img-post': 'finance/post/img-post.png',
};

type ManifestItem = {
	id: string;
	source: string;
	contentType: string;
	fileName: string;
	byteSize: number;
	width: number;
	height: number;
	occurredAt: string;
};

function manifest(): { items: ManifestItem[] } {
	return {
		items: [
			{ id: 'img-gallery', source: 'gallery', contentType: 'image/webp', fileName: 'chart.webp', byteSize: 4, width: 1200, height: 800, occurredAt: '2026-12-28T00:00:00.000Z' },
			{ id: 'img-post', source: 'post', contentType: 'image/png', fileName: 'table.png', byteSize: 5, width: 900, height: 1200, occurredAt: '2026-12-27T00:00:00.000Z' },
			{ id: 'img-video', source: 'gallery', contentType: 'video/mp4', fileName: 'clip.mp4', byteSize: 300, width: 1280, height: 720, occurredAt: '2026-12-26T00:00:00.000Z' },
			{ id: 'img-invalid', source: 'gallery', contentType: 'image/webp', fileName: 'bad.webp', byteSize: 1, width: 0, height: 10, occurredAt: 'not-a-date' },
		],
	};
}

type StoredRow = {
	source: string;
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

type FakeStatement = {
	query: string;
	args: unknown[];
	bind(...args: unknown[]): FakeStatement;
	all<T>(): Promise<{ results: T[] }>;
};

function createFakeD1() {
	const rows = new Map<string, StoredRow>();
	const sorted = () => [...rows.values()].sort((a, b) => (
		b.occurred_at.localeCompare(a.occurred_at)
		|| a.source.localeCompare(b.source)
		|| a.image_id.localeCompare(b.image_id)
	));
	const prepare = (query: string): FakeStatement => {
		const statement: FakeStatement = {
			query,
			args: [],
			bind(...args) {
				statement.args = args;
				return statement;
			},
			async all<T>() {
				const normalized = query.replace(/\s+/gu, ' ').trim();
				if (normalized.startsWith('SELECT source, image_id, object_key, file_name, width, height, occurred_at FROM finance_media')) {
					return {
						results: sorted().map((row) => ({
							source: row.source,
							image_id: row.image_id,
							object_key: row.object_key,
							file_name: row.file_name,
							width: row.width,
							height: row.height,
							occurred_at: row.occurred_at,
						})) as T[],
					};
				}
				if (normalized.startsWith('SELECT source, image_id, object_key FROM finance_media')) {
					return {
						results: sorted().map((row) => ({
							source: row.source,
							image_id: row.image_id,
							object_key: row.object_key,
						})) as T[],
					};
				}
				throw new Error(`Unexpected D1 query: ${normalized}`);
			},
		};
		return statement;
	};
	return {
		rows,
		prepare,
		async batch(statements: FakeStatement[]) {
			for (const statement of statements) {
				const normalized = statement.query.replace(/\s+/gu, ' ').trim();
				if (normalized.startsWith('DELETE FROM finance_media')) {
					rows.delete(`${String(statement.args[0])}:${String(statement.args[1])}`);
				} else if (normalized.startsWith('INSERT INTO finance_media')) {
					const [source, imageId, objectKey, fileName, contentType, byteSize, width, height, occurredAt, syncedAt] = statement.args;
					rows.set(`${source}:${imageId}`, {
						source: source as string,
						image_id: imageId as string,
						object_key: objectKey as string,
						file_name: fileName as string,
						content_type: contentType as string,
						byte_size: byteSize as number,
						width: width as number,
						height: height as number,
						occurred_at: occurredAt as string,
						synced_at: syncedAt as string,
					});
				} else {
					throw new Error(`Unexpected D1 batch statement: ${normalized}`);
				}
			}
			return [];
		},
	};
}

function createFakeR2() {
	const objects = new Map<string, { bytes: ArrayBuffer; contentType: string; etag: string }>();
	const head = vi.fn(async (key: string) => {
		const object = objects.get(key);
		if (!object) return null;
		return { size: object.bytes.byteLength, httpMetadata: { contentType: object.contentType } };
	});
	const put = vi.fn(async (key: string, bytes: ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }) => {
		objects.set(key, {
			bytes: bytes.slice(0),
			contentType: options?.httpMetadata?.contentType ?? 'application/octet-stream',
			etag: `"etag-${key}"`,
		});
	});
	const remove = vi.fn(async (key: string) => {
		objects.delete(key);
	});
	const get = vi.fn(async (key: string) => {
		const object = objects.get(key);
		if (!object) return null;
		return {
			body: new Response(object.bytes).body,
			size: object.bytes.byteLength,
			httpEtag: object.etag,
			writeHttpMetadata(headers: Headers) {
				headers.set('Content-Type', object.contentType);
			},
		};
	});
	return { objects, head, put, delete: remove, get };
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('blog finance media mirror', () => {
	it('validates the Aside allowlist and builds blog-owned keys', () => {
		const items = parseAsideFinanceMedia(manifest());
		expect(items).toEqual([
			expect.objectContaining({ id: 'img-gallery', source: 'gallery', objectKey: 'finance/gallery/img-gallery.webp', contentType: 'image/webp' }),
			expect.objectContaining({ id: 'img-post', source: 'post', objectKey: 'finance/post/img-post.png', contentType: 'image/png' }),
		]);
		expect(items.some((item) => item.id === 'img-video')).toBe(false);
		expect(items.some((item) => item.id === 'img-invalid')).toBe(false);
	});

	it('reads the public list only from the blog database and never calls Aside', async () => {
		const db = createFakeD1();
		db.rows.set('gallery:img-gallery', {
			source: 'gallery',
			image_id: 'img-gallery',
			object_key: 'finance/gallery/img-gallery.webp',
			file_name: 'chart.webp',
			content_type: 'image/webp',
			byte_size: 4,
			width: 1200,
			height: 800,
			occurred_at: '2026-12-28T00:00:00.000Z',
			synced_at: '2026-12-29T00:00:00.000Z',
		});
		const asideFetch = vi.fn(async () => {
			throw new Error('Aside must not be called by the public list.');
		});
		const testEnv = {
			...env,
			DB: db,
			ASIDE: { fetch: asideFetch },
		} as unknown as Env;
		const response = await app.request('/api/charts/finance-media', {}, testEnv);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toContain('max-age=300');
		const payload = await response.json<{
			items: Array<{ id: string; source: string; url: string; width: number; height: number }>;
			total: number;
			source: string;
			stale?: boolean;
		}>();
		expect(payload.total).toBe(1);
		expect(payload.source).toBe('Aside');
		expect(payload.stale).toBeUndefined();
		expect(payload.items).toEqual([
			expect.objectContaining({ id: 'img-gallery', source: 'gallery', url: '/media/finance/gallery/img-gallery.webp', width: 1200, height: 800 }),
		]);
		expect(asideFetch).not.toHaveBeenCalled();
	});

	it('copies metadata and image bytes into blog storage, resumes batches, skips matching objects, and prunes removals', async () => {
		const db = createFakeD1();
		const r2 = createFakeR2();
		let current = manifest();
		let listRequests = 0;
		let imageRequests = 0;
		const asideFetch = vi.fn(async (input: RequestInfo | URL) => {
			const request = input as Request;
			expect(request.headers.get('Authorization')).toBe('Bearer test-secret');
			if (request.url === LIST_URL) {
				listRequests += 1;
				return Response.json(current);
			}
			const prefix = `${LIST_URL}/`;
			if (!request.url.startsWith(prefix)) throw new Error(`Unexpected Aside URL: ${request.url}`);
			imageRequests += 1;
			const [source, rawId] = request.url.slice(prefix.length).split('/');
			const item = current.items.find((candidate) => candidate.source === source && candidate.id === decodeURIComponent(rawId ?? '') && candidate.id in IMAGE_BYTES);
			if (!item) return new Response('Not found', { status: 404 });
			return new Response(IMAGE_BYTES[item.id], { headers: { 'Content-Type': item.contentType } });
		});
		const testEnv = {
			...env,
			DB: db,
			MEDIA: r2,
			ASIDE: { fetch: asideFetch },
		} as unknown as Env;
		const authorization = { Authorization: 'Bearer test-secret' };

		const first = await app.request('/api/sync/finance-media?offset=0&limit=1', { method: 'POST', headers: authorization }, testEnv);
		expect(first.status).toBe(200);
		expect(await first.json()).toMatchObject({ batch: 1, total: 2, copied: 1, skipped: 0, removed: 0, complete: false, nextOffset: 1 });
		expect(db.rows.size).toBe(1);
		expect(r2.objects.size).toBe(1);

		const second = await app.request('/api/sync/finance-media?offset=1&limit=1', { method: 'POST', headers: authorization }, testEnv);
		expect(second.status).toBe(200);
		expect(await second.json()).toMatchObject({ batch: 1, total: 2, copied: 1, skipped: 0, removed: 0, complete: true, nextOffset: null });
		expect([...db.rows.keys()].sort()).toEqual(['gallery:img-gallery', 'post:img-post']);
		expect([...r2.objects.keys()].sort()).toEqual(Object.values(IMAGE_KEYS).sort());
		expect(imageRequests).toBe(2);

		const blogAsideFetch = vi.fn(async () => {
			throw new Error('Aside must not be called by public blog requests.');
		});
		const blogOnlyEnv = {
			...env,
			DB: db,
			MEDIA: r2,
			ASIDE: { fetch: blogAsideFetch },
		} as unknown as Env;
		const list = await app.request('/api/charts/finance-media', {}, blogOnlyEnv);
		expect(list.status).toBe(200);
		const payload = await list.json<{ items: Array<{ id: string; url: string }>; total: number }>();
		expect(payload.total).toBe(2);
		expect(payload.items.map((item) => item.url)).toEqual([
			'/media/finance/gallery/img-gallery.webp',
			'/media/finance/post/img-post.png',
		]);
		const gallery = payload.items[0]!;
		const image = await app.request(gallery.url, {}, blogOnlyEnv);
		expect(image.status).toBe(200);
		expect(image.headers.get('Content-Type')).toBe('image/webp');
		expect(image.headers.get('Cache-Control')).toContain('immutable');
		expect(Array.from(new Uint8Array(await image.arrayBuffer()))).toEqual([9, 8, 7, 6]);
		const etag = image.headers.get('etag');
		expect(etag).toBeTruthy();
		const conditional = await app.request(gallery.url, { headers: { 'If-None-Match': etag! } }, blogOnlyEnv);
		expect(conditional.status).toBe(304);

		const imagesBeforeRerun = imageRequests;
		const listsBeforeRerun = listRequests;
		const rerun = await app.request('/api/sync/finance-media?offset=0&limit=10', { method: 'POST', headers: authorization }, testEnv);
		expect(rerun.status).toBe(200);
		expect(await rerun.json()).toMatchObject({ batch: 2, total: 2, copied: 0, skipped: 2, removed: 0, complete: true, nextOffset: null });
		expect(listRequests).toBe(listsBeforeRerun + 1);
		expect(imageRequests).toBe(imagesBeforeRerun);

		current = { items: current.items.filter((item) => item.id === 'img-post') };
		const pruned = await app.request('/api/sync/finance-media?offset=0&limit=10', { method: 'POST', headers: authorization }, testEnv);
		expect(pruned.status).toBe(200);
		expect(await pruned.json()).toMatchObject({ batch: 1, total: 1, copied: 0, skipped: 1, removed: 1, complete: true, nextOffset: null });
		expect([...db.rows.keys()]).toEqual(['post:img-post']);
		expect([...r2.objects.keys()]).toEqual(['finance/post/img-post.png']);
		expect((await app.request(gallery.url, {}, blogOnlyEnv)).status).toBe(404);
		const afterPrune = await app.request('/api/charts/finance-media', {}, blogOnlyEnv);
		expect((await afterPrune.json<{ total: number }>()).total).toBe(1);
		expect(blogAsideFetch).not.toHaveBeenCalled();
	});

	it('requires the shared secret and validates the bounded batch', async () => {
		const asideFetch = vi.fn(async () => Response.json(manifest()));
		const testEnv = {
			...env,
			DB: createFakeD1(),
			MEDIA: createFakeR2(),
			ASIDE: { fetch: asideFetch },
		} as unknown as Env;
		const unauthorized = await app.request('/api/sync/finance-media', { method: 'POST' }, testEnv);
		expect(unauthorized.status).toBe(401);
		expect(asideFetch).not.toHaveBeenCalled();
		for (const query of ['offset=-1', 'offset=0&limit=0', 'offset=0&limit=16', 'offset=0&limit=1.5']) {
			const response = await app.request(`/api/sync/finance-media?${query}`, {
				method: 'POST',
				headers: { Authorization: 'Bearer test-secret' },
			}, testEnv);
			expect(response.status).toBe(400);
		}
		expect(asideFetch).not.toHaveBeenCalled();
	});
});
