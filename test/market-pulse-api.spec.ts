import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/server/index';
import { filterPublicMarketEvents, isPublicMarketEvent, type MarketEvent } from '../src/shared/marketPulse';

const env = { ASIDE_SYNC_SECRET: 'test-secret' } as unknown as Env;

const calendar = {
	markets: [
		{ city: 'New York', code: 'NYSE', timeZone: 'America/New_York', sessions: [{ open: '09:30', close: '16:00' }], holidays: { '2026-11-26': 'Thanksgiving Day' }, halfDays: { '2026-11-27': '13:00' } },
		{ city: 'London', code: 'LSE', timeZone: 'Europe/London', sessions: [{ open: '08:00', close: '16:30' }], holidays: {}, halfDays: {} },
		{ city: 'Hong Kong', code: 'HKEX', timeZone: 'Asia/Hong_Kong', sessions: [{ open: '09:30', close: '12:00' }, { open: '13:00', close: '16:00' }], holidays: {}, halfDays: {} },
	],
};

const claims: MarketEvent = {
	id: 'us-initial-jobless-claims-2026-12-31',
	title: 'US Initial Jobless Claims',
	detail: 'Weekly unemployment insurance claims',
	startsAt: '2026-12-31T13:30:00.000Z',
	category: 'employment',
	badge: 'CLAIMS',
	sourceUrl: 'https://www.dol.gov/ui/data.pdf',
};

const earnings: MarketEvent = {
	id: 'tsm-q4-2026-earnings',
	title: 'TSM earnings',
	detail: 'Q4 results',
	startsAt: '2027-01-15T07:00:00.000Z',
	category: 'earnings',
	badge: 'TSM',
	marketCapUsd: 1_100_000_000_000,
};

const payday: MarketEvent = {
	id: 'monthly-payday-2026-12',
	title: 'Payday',
	detail: 'Monthly salary · mainland China workday calendar',
	startsAt: '2026-12-31T08:00:00.000Z',
	category: 'product',
	badge: 'PAYDAY',
	sourceUrl: 'https://www.gov.cn/',
};

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('blog market sessions and event countdown API', () => {
	it('reads the market calendar from Aside with the shared bearer token', async () => {
		const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
			const request = input as Request;
			const url = new URL(request.url);
			expect(url.origin).toBe('https://aside.kkertin1214.workers.dev');
			expect(url.pathname).toBe('/api/internal/market-calendar');
			expect(request.headers.get('Authorization')).toBe('Bearer test-secret');
			expect(request.headers.get('Accept')).toBe('application/json');
			return new Response(JSON.stringify(calendar), { headers: { 'Content-Type': 'application/json' } });
		});
		const response = await app.request('/api/market/sessions', {}, {
			...env,
			ASIDE: { fetch: fetchMock } as unknown as Fetcher,
		} as Env);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('public, max-age=300, stale-while-revalidate=300');
		await expect(response.json()).resolves.toEqual({ markets: calendar.markets, stale: false });
		expect(fetchMock).toHaveBeenCalledOnce();
	});

	it('reads upcoming events from Aside and omits every Payday countdown', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-12-30T12:00:00.000Z'));
		const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
			const request = input as Request;
			const url = new URL(request.url);
			expect(url.pathname).toBe('/api/internal/market-events');
			expect(url.searchParams.get('from')).toBe('2026-12-30T11:59:00.000Z');
			expect(request.headers.get('Authorization')).toBe('Bearer test-secret');
			return new Response(JSON.stringify({ events: [payday, claims, earnings] }), { headers: { 'Content-Type': 'application/json' } });
		});
		const response = await app.request('/api/market/events', {}, {
			...env,
			ASIDE: { fetch: fetchMock } as unknown as Fetcher,
		} as Env);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('public, max-age=300, stale-while-revalidate=300');
		const payload = await response.json<{ events: Array<{ id: string }>; stale: boolean }>();
		expect(payload.events.map((event) => event.id)).toEqual([claims.id, earnings.id]);
		expect(payload.events).not.toContainEqual(expect.objectContaining({ badge: 'PAYDAY' }));
		expect(payload.stale).toBe(false);
	});

	it('filters Payday by id, badge or exact title without hiding unrelated events', () => {
		const synthetic: MarketEvent[] = [
			payday,
			{ ...payday, id: 'custom-product', badge: 'OTHER', title: 'Payday' },
			{ ...payday, id: 'another-product', badge: 'PAYDAY', title: 'Monthly salary' },
			{ ...claims, id: 'payday-lending-rules', title: 'Payday lending rules' },
		];
		expect(isPublicMarketEvent(synthetic[0]!)).toBe(false);
		expect(filterPublicMarketEvents(synthetic).map((event) => event.id)).toEqual(['payday-lending-rules']);
	});

	it('returns 503 without browser caching when Aside or its payload is unavailable', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		for (const path of ['/api/market/sessions', '/api/market/events']) {
			const unavailable = await app.request(path, {}, {
				...env,
				ASIDE: { fetch: vi.fn(async () => new Response('source unavailable', { status: 502 })) } as unknown as Fetcher,
			} as Env);
			expect(unavailable.status).toBe(503);
			expect(unavailable.headers.get('cache-control')).toBe('no-store');
			expect(unavailable.headers.get('retry-after')).toBe('120');
		}
		const invalid = await app.request('/api/market/sessions', {}, {
			...env,
			ASIDE: { fetch: vi.fn(async () => new Response(JSON.stringify({ markets: [{ code: 'NYSE' }] }), { headers: { 'Content-Type': 'application/json' } })) } as unknown as Fetcher,
		} as Env);
		expect(invalid.status).toBe(503);
	});
});
