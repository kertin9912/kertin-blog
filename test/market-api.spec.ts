import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/server/index';

const env = { ASIDE_SYNC_SECRET: 'test-secret' } as unknown as Env;

const chart = {
	symbol: 'QQQ',
	name: 'Invesco QQQ Trust',
	currency: 'USD',
	points: [
		{ date: '2025-01-17', close: 100, high: 101 },
		{ date: '2026-05-21', close: 200, high: 201 },
		{ date: '2026-10-06', close: 300, high: 310 },
		{ date: '2026-12-29', close: 270, high: 275 },
	],
	asOf: '2026-12-29',
	fetchedAt: '2026-12-29T22:00:00.000Z',
	source: 'Twelve Data',
	stale: false,
};

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('blog market chart API', () => {
	it('rejects symbols outside the Aside Markets set', async () => {
		const response = await app.request('/api/market/chart?symbol=BTC', {}, env);
		expect(response.status).toBe(400);
	});

	it('proxies a chart from Aside and derives ATH and leadership returns from full highs and closes', async () => {
		const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
			const request = input as Request;
			expect(request.url).toContain('/api/internal/market-chart?symbol=QQQ');
			expect(request.headers.get('Authorization')).toBe('Bearer test-secret');
			return new Response(JSON.stringify(chart), { status: 200, headers: { 'Content-Type': 'application/json' } });
		});
		const response = await app.request('/api/market/chart?symbol=qqq', {}, {
			...env,
			ASIDE: { fetch: fetchMock } as unknown as Fetcher,
		} as Env);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toContain('max-age=300');
		await expect(response.json()).resolves.toMatchObject({
			symbol: 'QQQ',
			points: chart.points.map(({ date, close }) => ({ date, close })),
			context: {
				athPrice: 310,
				athDate: '2026-10-06',
				daysSinceAth: 84,
				drawdownPercent: expect.closeTo((270 / 310 - 1) * 100, 8),
				warsh: { percent: expect.closeTo(35, 8), days: 221 },
				trumpSecondTerm: { percent: expect.closeTo(170, 8), days: 708 },
			},
		});
		expect(fetchMock).toHaveBeenCalledOnce();
	});

	it('returns 503 when the source is unavailable', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const response = await app.request('/api/market/chart?symbol=SPY', {}, {
			...env,
			ASIDE: { fetch: vi.fn(async () => new Response('source unavailable', { status: 502 })) } as unknown as Fetcher,
		} as Env);
		expect(response.status).toBe(503);
	});
});
