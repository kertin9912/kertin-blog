import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/server/index';

const env = { ASIDE_SYNC_SECRET: 'test-secret' } as unknown as Env;

function manifest() {
	return {
		items: [
			{ id: 'img-gallery', source: 'gallery', contentType: 'image/webp', fileName: 'chart.webp', byteSize: 100, width: 1200, height: 800, occurredAt: '2026-12-28T00:00:00.000Z' },
			{ id: 'img-post', source: 'post', contentType: 'image/png', fileName: 'table.png', byteSize: 200, width: 900, height: 1200, occurredAt: '2026-12-27T00:00:00.000Z' },
			{ id: 'img-video', source: 'gallery', contentType: 'video/mp4', fileName: 'clip.mp4', byteSize: 300, width: 1280, height: 720, occurredAt: '2026-12-26T00:00:00.000Z' },
			{ id: 'img-invalid', source: 'gallery', contentType: 'image/webp', fileName: 'bad.webp', byteSize: 1, width: 0, height: 10, occurredAt: 'not-a-date' },
		],
	};
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('blog finance media bridge', () => {
	it('normalizes the Aside allowlist, drops video and builds blog-owned media URLs', async () => {
		const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
			const request = input as Request;
			expect(request.url).toBe('https://aside.kkertin1214.workers.dev/api/internal/finance-media');
			expect(request.headers.get('Authorization')).toBe('Bearer test-secret');
			return Response.json(manifest());
		});
		const response = await app.request('/api/charts/finance-media', {}, {
			...env,
			ASIDE: { fetch: fetchMock } as unknown as Fetcher,
		} as Env);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toContain('max-age=300');
		const payload = await response.json<{ items: Array<{ id: string; source: string; url: string; width: number; height: number }>; total: number; source: string }>();
		expect(payload.total).toBe(2);
		expect(payload.source).toBe('Aside');
		expect(payload.items).toEqual([
			expect.objectContaining({ id: 'img-gallery', source: 'gallery', url: '/media/finance/gallery/img-gallery.webp', width: 1200, height: 800 }),
			expect.objectContaining({ id: 'img-post', source: 'post', url: '/media/finance/post/img-post.png', width: 900, height: 1200 }),
		]);
		expect(payload.items.some((item) => item.id === 'img-video')).toBe(false);
	});

	it('returns 503 when the Aside media bridge is unavailable', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const response = await app.request('/api/charts/finance-media', {}, {
			...env,
			ASIDE: { fetch: vi.fn(async () => new Response('offline', { status: 502 })) } as unknown as Fetcher,
		} as Env);
		expect(response.status).toBe(503);
	});

	it('copies a selected image into blog R2 once and serves conditional requests', async () => {
		const objects = new Map<string, { bytes: ArrayBuffer; contentType: string; etag: string }>();
		let putCount = 0;
		const MEDIA = {
			get: vi.fn(async (key: string) => {
				const object = objects.get(key);
				if (!object) return null;
				return {
					body: new Response(object.bytes).body,
					size: object.bytes.byteLength,
					httpEtag: object.etag,
					writeHttpMetadata(headers: Headers) { headers.set('Content-Type', object.contentType); },
				};
			}),
			put: vi.fn(async (key: string, bytes: ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }) => {
				putCount += 1;
				objects.set(key, {
					bytes: bytes.slice(0),
					contentType: options?.httpMetadata?.contentType ?? 'application/octet-stream',
					etag: `"etag-${key}"`,
				});
			}),
		};
		const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
			const request = input as Request;
			expect(request.url).toBe('https://aside.kkertin1214.workers.dev/api/internal/finance-media/gallery/img-gallery');
			expect(request.headers.get('Authorization')).toBe('Bearer test-secret');
			return new Response(new Uint8Array([1, 2, 3]).buffer, { status: 200, headers: { 'Content-Type': 'image/webp' } });
		});
		const testEnv = {
			...env,
			MEDIA,
			ASIDE: { fetch: fetchMock } as unknown as Fetcher,
		} as unknown as Env;

		const first = await app.request('/media/finance/gallery/img-gallery.webp', {}, testEnv);
		expect(first.status).toBe(200);
		expect(first.headers.get('Content-Type')).toBe('image/webp');
		expect(first.headers.get('Cache-Control')).toContain('immutable');
		expect(Array.from(new Uint8Array(await first.arrayBuffer()))).toEqual([1, 2, 3]);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(putCount).toBe(1);

		const second = await app.request('/media/finance/gallery/img-gallery.webp', {}, testEnv);
		expect(second.status).toBe(200);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(putCount).toBe(1);

		const conditional = await app.request('/media/finance/gallery/img-gallery.webp', {
			headers: { 'If-None-Match': '"etag-finance/gallery/img-gallery.webp"' },
		}, testEnv);
		expect(conditional.status).toBe(304);
	});
});
