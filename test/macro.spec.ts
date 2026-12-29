import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseGdpNow } from '../src/server/gdpNow';
import { loadInflationNowcast, parseInflationFeed } from '../src/server/inflationNowcast';

const SERIES = ['CPI Inflation', 'Core CPI Inflation', 'PCE Inflation', 'Core PCE Inflation'];
const ACTUALS = SERIES.map((name) => `Actual ${name}`);

const december = {
	chart: { subcaption: '2026-12', _comment: '2026-12-28 00:00' },
	dataset: [
		...SERIES.map((seriesname, index) => ({
			seriesname,
			data: [
				{ value: '0', tooltext: `${seriesname}{br}12/01{br}0` },
				{ value: String([3.4049, 2.9265, 3.5703, 3.3764][index]), tooltext: `${seriesname}{br}12/28{br}` },
			],
		})),
		...ACTUALS.map((seriesname) => ({
			seriesname,
			data: [{ value: '', tooltext: `${seriesname}{br}12/28{br}` }],
		})),
	],
};

const november = {
	chart: { subcaption: '2026-11', _comment: '2026-12-15 00:00' },
	dataset: [
		...SERIES.map((seriesname, index) => ({
			seriesname,
			data: [{ value: String([3.1, 2.8, 3.4, 3.2][index]), tooltext: `${seriesname}{br}11/02{br}` }],
		})),
		...ACTUALS.map((seriesname, index) => ({
			seriesname,
			data: [{ value: index === 0 ? '3.05' : '', tooltext: `${seriesname}{br}12/15{br}` }],
		})),
	],
};

const quarter = {
	chart: { subcaption: '2026:Q4', _comment: '2026-12-28 00:00' },
	dataset: SERIES.map((seriesname) => ({
		seriesname,
		data: [{ value: '2', tooltext: `${seriesname}{br}12/02{br}` }],
	})),
};

const gdpNowPage = (value = '0.8%%') => [
	'<!doctype html><html><body>',
	`<p class="data-value">${value}</p>`,
	'<p><strong>Fourth-Quarter GDPNow Estimate for 2026:Q4</strong></p>',
	'<p><strong>Updated:</strong> December 23, 2026</p>',
	'<p><strong>Next update:</strong> January 04, 2027</p>',
	'<script>',
	'var forecastQuarters = ["12/31/2026","12/31/2026","9/30/2026","9/30/2026"];',
	'var gdpForecast_change = [1.47,0.78,2.1,2.2];',
	'var forecastDates_change = ["12/17/2026","12/23/2026","7/1/2026","7/2/2026"];',
	'</script></body></html>',
].join('\n');

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('Cleveland Fed inflation feed parser', () => {
	it('sorts target periods, preserves a genuine zero and keeps missing actuals null', () => {
		const parsed = parseInflationFeed([december, november], 'year');
		expect(parsed.updated).toBe('2026-12-28');
		expect(parsed.periods.map((period) => period.target)).toEqual(['2026-11', '2026-12']);
		expect(parsed.periods[0]!.actual[0]).toEqual({ date: '2026-12-15', value: 3.05 });
		expect(parsed.periods[0]!.actual[1]).toBeNull();
		expect(parsed.periods[1]!.series[0]![0]).toEqual({ date: '2026-12-01', value: 0 });
		expect(parsed.periods[1]!.series[0]!.at(-1)?.value).toBeCloseTo(3.4049);
	});

	it('accepts quarterly targets without actual releases', () => {
		const parsed = parseInflationFeed([quarter], 'quarter');
		expect(parsed.periods[0]!.target).toBe('2026:Q4');
		expect(parsed.periods[0]!.actual).toEqual([null, null, null, null]);
		expect(parsed.periods[0]!.series[0]![0]!.date).toBe('2026-12-02');
		expect(() => parseInflationFeed([december], 'quarter')).toThrow('Wrong inflation frequency');
		expect(() => parseInflationFeed([quarter], 'month')).toThrow('Wrong inflation frequency');
	});

	it('rejects malformed values, future observations and missing timestamps', () => {
		const badValue = structuredClone(december);
		badValue.dataset[0]!.data[1]!.value = 'NaN';
		expect(() => parseInflationFeed([badValue], 'year')).toThrow('Invalid inflation observation');
		const future = structuredClone(december);
		future.chart._comment = '2026-12-27 00:00';
		expect(() => parseInflationFeed([future], 'year')).toThrow('Invalid observation date');
		const noStamp = structuredClone(december);
		noStamp.chart._comment = '';
		expect(() => parseInflationFeed([noStamp], 'year')).toThrow('Missing source timestamp');
	});
});

describe('Atlanta Fed GDPNow parser', () => {
	it('reads the latest estimate, dates and current-quarter forecast path', () => {
		const parsed = parseGdpNow(gdpNowPage());
		expect(parsed).toMatchObject({
			value: 0.8,
			quarter: '2026:Q4',
			updated: '2026-12-23',
			nextUpdate: '2027-01-04',
		});
		expect(parsed.history).toEqual([
			{ date: '2026-12-17', value: 1.47 },
			{ date: '2026-12-23', value: 0.78 },
		]);
	});

	it('drops history that disagrees with the displayed estimate and tolerates missing arrays', () => {
		const mismatch = parseGdpNow(gdpNowPage('2.5%%'));
		expect(mismatch.value).toBe(2.5);
		expect(mismatch.history).toEqual([]);
		const noArrays = parseGdpNow(gdpNowPage().replace(/<script>[\s\S]*?<\/script>/u, ''));
		expect(noArrays.value).toBe(0.8);
		expect(noArrays.history).toEqual([]);
	});

	it('requires a latest estimate on the page', () => {
		expect(() => parseGdpNow('<html><body>No estimate here.</body></html>')).toThrow('did not include a latest estimate');
	});
});

describe('macro snapshot loader', () => {
	it('retains the last validated inflation snapshot when a refresh fails', async () => {
		const store = new Map<string, Response>();
		vi.stubGlobal('caches', {
			open: async () => ({
				match: async (request: Request) => store.get(request.url)?.clone(),
				put: async (request: Request, response: Response) => {
					store.set(request.url, response.clone());
				},
			}),
		} as unknown as CacheStorage);
		const fetchMock = vi.fn(async () => new Response(JSON.stringify([december, november]), { status: 200 }));
		vi.stubGlobal('fetch', fetchMock);
		const realNow = Date.now();
		vi.spyOn(Date, 'now').mockReturnValue(realNow);

		const first = await loadInflationNowcast('year');
		expect(first.target).toBe('2026-12');
		expect(first.metrics).toHaveLength(4);
		expect(first.metrics[3]!.latest?.value).toBeCloseTo(3.3764);
		expect(first.metrics[0]!.history).toHaveLength(2);
		expect(fetchMock).toHaveBeenCalledTimes(1);

		vi.spyOn(Date, 'now').mockReturnValue(realNow + 31 * 60 * 1000);
		fetchMock.mockRejectedValueOnce(new Error('offline'));
		const stale = await loadInflationNowcast('year');
		expect(stale.stale).toBe(true);
		expect(stale.target).toBe(first.target);
		expect(fetchMock).toHaveBeenCalledTimes(2);

		const throttled = await loadInflationNowcast('year');
		expect(throttled.stale).toBe(true);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});
});
