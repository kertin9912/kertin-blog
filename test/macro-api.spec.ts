import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/server/index';

const env = {} as Env;
const series = ['CPI Inflation', 'Core CPI Inflation', 'PCE Inflation', 'Core PCE Inflation'];
const feed = [{
	chart: { subcaption: '2026-12', _comment: '2026-12-28 00:00' },
	dataset: [
		...series.map((seriesname, index) => ({
			seriesname,
			data: [
				{ value: '0', tooltext: `${seriesname}{br}12/01{br}0` },
				{ value: String([3.4049, 2.9265, 3.5703, 3.3764][index]), tooltext: `${seriesname}{br}12/28{br}` },
			],
		})),
		...series.map((seriesname) => ({
			seriesname: `Actual ${seriesname}`,
			data: [{ value: '', tooltext: `Actual ${seriesname}{br}12/28{br}` }],
		})),
	],
}];
const gdpNowPage = [
	'<p class="data-value">0.8%%</p>',
	'<strong>Fourth-Quarter GDPNow Estimate for 2026:Q4</strong>',
	'<strong>Updated:</strong> December 23, 2026',
	'<strong>Next update:</strong> January 04, 2027',
	'<script>',
	'var forecastQuarters = ["12/31/2026","12/31/2026"];',
	'var gdpForecast_change = [1.47,0.78];',
	'var forecastDates_change = ["12/17/2026","12/23/2026"];',
	'</script>',
].join('\n');

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('blog macro API', () => {
	it('serves a validated Cleveland Fed nowcast with browser cache metadata', async () => {
		vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(feed), { status: 200 })));
		const response = await app.request('/api/market/inflation?mode=year', {}, env);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toContain('max-age=300');
		await expect(response.json()).resolves.toMatchObject({
			mode: 'year',
			target: '2026-12',
			updated: '2026-12-28',
			source: 'Cleveland Fed',
		});
	});

	it('rejects an unknown inflation frequency before calling the source', async () => {
		const fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);
		const response = await app.request('/api/market/inflation?mode=week', {}, env);
		expect(response.status).toBe(400);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('serves the Atlanta Fed GDPNow estimate and forecast path', async () => {
		vi.stubGlobal('fetch', vi.fn(async () => new Response(gdpNowPage, { status: 200 })));
		const response = await app.request('/api/market/gdpnow', {}, env);
		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toMatchObject({
			value: 0.8,
			quarter: '2026:Q4',
			updated: '2026-12-23',
			nextUpdate: '2027-01-04',
			history: [
				{ date: '2026-12-17', value: 1.47 },
				{ date: '2026-12-23', value: 0.78 },
			],
			source: 'Atlanta Fed',
		});
	});

	it('returns 503 when a macro source is unavailable', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		vi.stubGlobal('fetch', vi.fn(async () => new Response('offline', { status: 502 })));
		for (const path of ['/api/market/inflation?mode=year', '/api/market/gdpnow']) {
			const response = await app.request(path, {}, env);
			expect(response.status).toBe(503);
			expect(response.headers.get('cache-control')).toBe('no-store');
		}
	});
});
