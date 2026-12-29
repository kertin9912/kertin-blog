import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/server/index';
import { parseFredCsv, transformUsMacroSeries } from '../src/server/usMacro';
import { US_MACRO_METRICS } from '../src/shared/usMacro';

const env = {} as Env;

function monthlyCsv(seriesId: string) {
	const rows = [`observation_date,${seriesId}`];
	for (let index = 0; index < 83; index += 1) {
		const date = new Date(Date.UTC(2020, index, 1)).toISOString().slice(0, 10);
		let value = 100 + index;
		if (seriesId === 'ICSA') value *= 1000;
		rows.push(`${date},${value}`);
	}
	return rows.join('\n');
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('U.S. macro dashboard data', () => {
	it('parses single-series FRED CSV, skips missing values and rejects the wrong series', () => {
		const points = parseFredCsv(
			'\uFEFFobservation_date,PAYEMS\n2026-02-01,102\n2026-01-01,100\n2026-03-01,.\n',
			'PAYEMS',
		);
		expect(points).toEqual([
			{ date: '2026-01-01', value: 100 },
			{ date: '2026-02-01', value: 102 },
		]);
		expect(() => parseFredCsv('observation_date,UNRATE\n2026-01-01,4.0\n', 'PAYEMS')).toThrow(/unexpected header/u);
		expect(() => parseFredCsv('observation_date,PAYEMS\nnot-a-date,100\n', 'PAYEMS')).toThrow(/invalid date/u);
	});

	it('computes exact year-over-year joins, monthly changes and four-week averages before trimming to 2021', () => {
		const yoyPoints = [
			{ date: '2020-01-01', value: 100 },
			{ date: '2020-02-01', value: 200 },
			{ date: '2021-01-01', value: 110 },
			{ date: '2021-02-01', value: 260 },
			{ date: '2022-01-01', value: 121 },
		];
		expect(transformUsMacroSeries(yoyPoints, 'yoy')).toEqual([
			{ date: '2021-01-01', value: expect.closeTo(10, 8) },
			{ date: '2021-02-01', value: expect.closeTo(30, 8) },
			{ date: '2022-01-01', value: expect.closeTo(10, 8) },
		]);
		expect(transformUsMacroSeries([
			{ date: '2020-12-01', value: 100 },
			{ date: '2021-01-01', value: 105 },
			{ date: '2021-02-01', value: 108 },
		], 'monthlyChange')).toEqual([
			{ date: '2021-01-01', value: 5 },
			{ date: '2021-02-01', value: 3 },
		]);
		expect(transformUsMacroSeries([
			{ date: '2021-01-01', value: 100 },
			{ date: '2021-01-08', value: 200 },
			{ date: '2021-01-15', value: 300 },
			{ date: '2021-01-22', value: 400 },
		], 'fourWeekAverage', 1 / 1000)).toEqual([{ date: '2021-01-22', value: 0.25 }]);
	});

	it('serves all 22 FRED series as a normalized, browser-cacheable dashboard', async () => {
		const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
			const url = new URL(String(input));
			expect(url.origin).toBe('https://fred.stlouisfed.org');
			expect(url.pathname).toBe('/graph/fredgraph.csv');
			expect(url.searchParams.get('cosd')).toBe('2020-01-01');
			const id = url.searchParams.get('id');
			expect(id).toBeTruthy();
			return new Response(monthlyCsv(id!), { headers: { 'Content-Type': 'text/csv' } });
		});
		vi.stubGlobal('fetch', fetchMock);
		const response = await app.request('/api/market/us-macro', {}, env);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toContain('max-age=300');
		const payload = await response.json<{
			metrics: Array<{ id: string; latest: { date: string; value: number }; previous: { date: string; value: number } | null; history: Array<{ date: string; value: number }> }>;
			fetchedAt: string;
			latestObservation: string;
			source: string;
			stale?: boolean;
		}>();
		expect(payload.source).toBe('FRED');
		expect(payload.stale).toBe(false);
		expect(payload.latestObservation).toBe('2026-11-01');
		expect(payload.metrics.map((metric) => metric.id)).toEqual(US_MACRO_METRICS.map((metric) => metric.id));
		expect(fetchMock).toHaveBeenCalledTimes(US_MACRO_METRICS.length);
		expect(new Set(fetchMock.mock.calls.map(([input]) => new URL(String(input)).searchParams.get('id'))).size).toBe(US_MACRO_METRICS.length);
		for (const metric of payload.metrics) {
			expect(metric.history[0]?.date).toBe('2021-01-01');
			expect(metric.history.at(-1)).toEqual(metric.latest);
			expect(metric.history.length).toBe(71);
		}
		const byId = new Map(payload.metrics.map((metric) => [metric.id, metric]));
		expect(byId.get('gdp')!.latest.value).toBe(182);
		expect(byId.get('payrolls')!.latest.value).toBe(1);
		expect(byId.get('cpi')!.latest.value).toBeCloseTo((182 / 170 - 1) * 100, 8);
		expect(byId.get('initialClaims')!.latest.value).toBe(180.5);
		expect(byId.get('initialClaims')!.previous!.value).toBe(179.5);
	});

	it('returns a no-store 503 when a source fails', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		vi.stubGlobal('fetch', vi.fn(async () => new Response('offline', { status: 502 })));
		const response = await app.request('/api/market/us-macro', {}, env);
		expect(response.status).toBe(503);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(response.headers.get('retry-after')).toBe('120');
		await expect(response.json()).resolves.toEqual({ error: 'The U.S. macro dashboard is temporarily unavailable.' });
	});
});
