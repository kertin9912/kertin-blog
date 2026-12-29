import { INFLATION_MEASURES, type InflationMode, type InflationNowcastData, type MacroPoint } from '../shared/macro';
import { loadCachedResource, readTextLimited } from './resourceCache';

const SERIES_NAMES = ['CPI Inflation', 'Core CPI Inflation', 'PCE Inflation', 'Core PCE Inflation'] as const;
const ACTUAL_SERIES_NAMES = ['Actual CPI Inflation', 'Actual Core CPI Inflation', 'Actual PCE Inflation', 'Actual Core PCE Inflation'] as const;
const TARGET_PATTERN = /^(\d{4})[-:](?:Q([1-4])|(\d{1,2}))$/;
const CACHE_SECONDS = 30 * 60;
const MAX_RESPONSE_BYTES = 16 * 1024 * 1024;
const CHART_MARKERS = ['{\r\n"chart"', '{\n"chart"'] as const;

export type InflationPeriod = {
	target: string;
	series: MacroPoint[][];
	actual: (MacroPoint | null)[];
};

export type ParsedInflationFeed = {
	updated: string;
	periods: InflationPeriod[];
};

function isoDate(year: number, month: number, day: number) {
	const value = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
	const time = Date.parse(`${value}T00:00:00Z`);
	if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) throw new Error('Invalid observation date');
	return value;
}

function isIsoDate(value: string) {
	return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`));
}

function targetKey(target: string) {
	const match = TARGET_PATTERN.exec(target);
	if (!match) return 0;
	const year = Number(match[1]);
	const month = match[2] ? Number(match[2]) * 3 : Number(match[3]);
	return year * 12 + month;
}

function findDataset(datasets: unknown[], name: string): unknown {
	const dataset = datasets.find((candidate) => candidate && typeof candidate === 'object'
		&& (candidate as { seriesname?: unknown }).seriesname === name);
	if (!dataset) throw new Error('Missing inflation series');
	return dataset;
}

function readPoints(dataset: unknown, targetYear: number, targetMonth: number, updated: string) {
	const data = (dataset as { data?: unknown }).data;
	if (!Array.isArray(data) || data.length > 500) throw new Error('Invalid inflation series');
	const points = new Map<string, number>();
	for (const rawEntry of data) {
		if (!rawEntry || typeof rawEntry !== 'object') throw new Error('Invalid inflation observation');
		const entry = rawEntry as { value?: unknown; tooltext?: unknown };
		if (entry.value == null || String(entry.value).trim() === '') continue;
		const value = Number(entry.value);
		if (!Number.isFinite(value) || Math.abs(value) > 100) throw new Error('Invalid inflation observation');
		const day = /\{br\}(\d{1,2})\/(\d{1,2})\{br\}/.exec(String(entry.tooltext ?? ''));
		if (!day) throw new Error('Invalid inflation observation');
		const observationMonth = Number(day[1]);
		const observationDay = Number(day[2]);
		if (observationMonth < 1 || observationMonth > 12) throw new Error('Invalid observation date');
		const observationYear = targetYear
			+ (observationMonth - targetMonth > 6 ? -1 : observationMonth - targetMonth < -6 ? 1 : 0);
		const date = isoDate(observationYear, observationMonth, observationDay);
		if (date > updated) throw new Error('Invalid observation date');
		points.set(date, value);
	}
	return [...points].map(([date, value]) => ({ date, value })).sort((left, right) => left.date.localeCompare(right.date));
}

/**
 * Validates the last periods of Cleveland Fed's nowcast archive. Source cells
 * that are empty stay missing; a genuine zero is preserved.
 */
export function parseInflationFeed(raw: unknown, mode: InflationMode): ParsedInflationFeed {
	if (!Array.isArray(raw) || raw.length === 0 || raw.length > 1000) throw new Error('Invalid inflation feed');
	let updated = '';
	const periods = raw.map((rawChart): InflationPeriod => {
		if (!rawChart || typeof rawChart !== 'object') throw new Error('Invalid inflation feed');
		const chart = (rawChart as { chart?: unknown }).chart as { subcaption?: unknown; _comment?: unknown } | undefined;
		if (!chart || typeof chart !== 'object') throw new Error('Invalid inflation feed');
		const target = String(chart.subcaption ?? '');
		const match = TARGET_PATTERN.exec(target);
		if (!match) throw new Error('Invalid forecast target');
		if (mode === 'quarter' ? !match[2] : !match[3]) throw new Error('Wrong inflation frequency');
		const year = Number(match[1]);
		const month = match[2] ? Number(match[2]) * 3 : Number(match[3]);
		if (month < 1 || month > 12) throw new Error('Invalid forecast target');
		const stamp = String(chart._comment ?? '').slice(0, 10);
		if (!isIsoDate(stamp)) throw new Error('Missing source timestamp');
		if (stamp > updated) updated = stamp;
		const datasets = (rawChart as { dataset?: unknown }).dataset;
		if (!Array.isArray(datasets)) throw new Error('Invalid inflation feed');
		const series = SERIES_NAMES.map((name) => readPoints(findDataset(datasets, name), year, month, stamp));
		const actual = mode === 'quarter'
			? ACTUAL_SERIES_NAMES.map(() => null)
			: ACTUAL_SERIES_NAMES.map((name) => {
				const points = readPoints(findDataset(datasets, name), year, month, stamp);
				return points.at(-1) ?? null;
			});
		return { target, series, actual };
	});
	periods.sort((left, right) => targetKey(left.target) - targetKey(right.target));
	if (!periods.at(-1)?.series.some((series) => series.length > 0)) throw new Error('Empty latest nowcast');
	return { updated, periods };
}

function lastChartStarts(text: string) {
	const marker = CHART_MARKERS.find((candidate) => text.includes(candidate));
	if (!marker) return [];
	const starts: number[] = [];
	let index = text.lastIndexOf(marker);
	while (index >= 0) {
		starts.push(index);
		index = text.lastIndexOf(marker, index - 1);
	}
	return starts.sort((left, right) => left - right);
}

function latestCharts(rawText: string): unknown {
	const text = rawText.replace(/^\uFEFF/, '').trim();
	const starts = lastChartStarts(text);
	if (starts.length > 0) {
		const from = starts[Math.max(0, starts.length - 3)];
		try {
			return JSON.parse(`[${text.slice(from)}`);
		} catch {
			// Fall through to the complete archive if the tail was not a clean slice.
		}
	}
	return JSON.parse(text);
}

export async function loadInflationNowcast(mode: InflationMode): Promise<InflationNowcastData> {
	return loadCachedResource<InflationNowcastData>(`inflation/${mode}/v1`, CACHE_SECONDS, async () => {
		const response = await fetch(
			`https://www.clevelandfed.org/-/media/files/webcharts/inflationnowcasting/nowcast_${mode}.json`,
			{ headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(25_000) },
		);
		if (!response.ok) throw new Error(`Cleveland Fed responded with ${response.status}.`);
		const text = await readTextLimited(response, MAX_RESPONSE_BYTES);
		const parsed = parseInflationFeed(latestCharts(text), mode);
		const latest = parsed.periods.at(-1)!;
		const metrics = INFLATION_MEASURES.map((measure, index) => {
			const history = latest.series[index].slice(-60);
			return {
				measure,
				latest: history.at(-1) ?? null,
				actual: latest.actual[index] ?? null,
				history,
			};
		});
		return {
			mode,
			target: latest.target,
			updated: parsed.updated,
			metrics,
			fetchedAt: new Date().toISOString(),
			source: 'Cleveland Fed' as const,
		};
	});
}
