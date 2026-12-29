import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/server/index';

const env = { ASIDE_SYNC_SECRET: 'test-secret' } as unknown as Env;

const chart = {
	symbol: 'QQQ',
	name: 'Invesco QQQ Trust',
	currency: 'USD',
	points: [{ date: '2026-12-31', close: 600.25 }],
	asOf: '2026-12-31',
	fetchedAt: '2026-12-31T00:00:00.000Z',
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

	it('proxies a chart from Aside with the shared server secret', async () => {
		const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
			expect(String(input)).toContain('/api/internal/market-chart?symbol=QQQ');
			const headers = init?.headers as Record<string, string>;
			expect(headers.Authorization).toBe('Bearer test-secret');
			return new Response(JSON.stringify(chart), { status: 200, headers: { 'Content-Type': 'application/json' } });
		});
		vi.stubGlobal('fetch', fetchMock);
		const response = await app.request('/api/market/chart?symbol=qqq', {}, env);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toContain('max-age=300');
		await expect(response.json()).resolves.toMatchObject({ symbol: 'QQQ', points: chart.points });
		expect(fetchMock).toHaveBeenCalledOnce();
	});

	it('returns 503 when the source is unavailable', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		vi.stubGlobal('fetch', vi.fn(async () => new Response('source unavailable', { status: 502 })));
		const response = await app.request('/api/market/chart?symbol=SPY', {}, env);
		expect(response.status).toBe(503);
	});
});
