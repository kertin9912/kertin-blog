import type { MacroPoint } from '../shared/macro';
import {
	US_MACRO_METRICS,
	type UsMacroDashboardData,
	type UsMacroMetric,
	type UsMacroMetricId,
} from '../shared/usMacro';
import { loadCachedResource, readTextLimited } from './resourceCache';

const CACHE_SECONDS = 30 * 60;
const FETCH_START = '2020-01-01';
const DISPLAY_START = '2021-01-01';
const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
const MAX_ROWS = 10_000;
const MAX_HISTORY_POINTS = 5_000;
const FETCH_CONCURRENCY = 4;
const FRED_CSV_URL = 'https://fred.stlouisfed.org/graph/fredgraph.csv';

type Transform = 'level' | 'yoy' | 'monthlyChange' | 'fourWeekAverage';
type SeriesConfig = { transform: Transform; scale?: number };

const SERIES_CONFIG: Record<UsMacroMetricId, SeriesConfig> = {
	gdp: { transform: 'level' },
	realPce: { transform: 'yoy' },
	realRetailSales: { transform: 'yoy' },
	industrialProduction: { transform: 'yoy' },
	payrolls: { transform: 'monthlyChange' },
	unemployment: { transform: 'level' },
	participation: { transform: 'level' },
	averageHourlyEarnings: { transform: 'yoy' },
	initialClaims: { transform: 'fourWeekAverage', scale: 1 / 1000 },
	jobOpenings: { transform: 'level' },
	cpi: { transform: 'yoy' },
	coreCpi: { transform: 'yoy' },
	pce: { transform: 'yoy' },
	corePce: { transform: 'yoy' },
	fedFunds: { transform: 'level' },
	treasury10y: { transform: 'level' },
	curve2s10s: { transform: 'level' },
	highYieldSpread: { transform: 'level' },
	realDisposableIncome: { transform: 'yoy' },
	consumerSentiment: { transform: 'level' },
	housingStarts: { transform: 'level' },
	mortgage30y: { transform: 'level' },
};

function isIsoDate(value: string) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const time = Date.parse(`${value}T00:00:00Z`);
	return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/**
 * Parses a single-series FRED CSV response. Missing observations (`.`) are
 * skipped; malformed headers, dates or values fail the whole load so that a
 * changed source format cannot silently enter the dashboard.
 */
export function parseFredCsv(text: string, seriesId: string): MacroPoint[] {
	const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/u).filter((line) => line.trim().length > 0);
	if (lines.length < 2 || lines.length > MAX_ROWS) throw new Error(`FRED returned an invalid row count for ${seriesId}.`);
	const header = lines[0]!.split(',').map((part) => part.trim());
	if ((header[0] !== 'observation_date' && header[0] !== 'DATE') || header[1] !== seriesId || header.length !== 2) {
		throw new Error(`FRED returned an unexpected header for ${seriesId}.`);
	}
	const points = new Map<string, number>();
	for (const line of lines.slice(1)) {
		const [dateRaw, valueRaw] = line.split(',');
		const date = dateRaw?.trim() ?? '';
		const raw = valueRaw?.trim() ?? '';
		if (!isIsoDate(date)) throw new Error(`FRED returned an invalid date for ${seriesId}.`);
		if (raw === '' || raw === '.') continue;
		const value = Number(raw);
		if (!Number.isFinite(value)) throw new Error(`FRED returned an invalid value for ${seriesId}.`);
		points.set(date, value);
	}
	const sorted = [...points].map(([date, value]) => ({ date, value })).sort((left, right) => left.date.localeCompare(right.date));
	if (sorted.length === 0) throw new Error(`FRED returned no observations for ${seriesId}.`);
	return sorted;
}

function oneYearEarlier(date: string) {
	return `${Number(date.slice(0, 4)) - 1}${date.slice(4)}`;
}

/**
 * Applies the dashboard's stated transformation before trimming the chart
 * window. Year-over-year changes join by exact calendar month, so missing
 * releases cannot shift the comparison base.
 */
export function transformUsMacroSeries(points: MacroPoint[], transform: Transform, scale = 1): MacroPoint[] {
	let transformed: MacroPoint[];
	if (transform === 'level') {
		transformed = points;
	} else if (transform === 'yoy') {
		const values = new Map(points.map((point) => [point.date, point.value]));
		transformed = points.flatMap((point) => {
			const prior = values.get(oneYearEarlier(point.date));
			if (prior === undefined || prior === 0) return [];
			return [{ date: point.date, value: (point.value / prior - 1) * 100 }];
		});
	} else if (transform === 'monthlyChange') {
		transformed = points.slice(1).map((point, index) => ({
			date: point.date,
			value: point.value - points[index]!.value,
		}));
	} else {
		transformed = points.slice(3).map((point, index) => {
			const window = points.slice(index, index + 4);
			return {
				date: point.date,
				value: window.reduce((sum, observation) => sum + observation.value, 0) / window.length,
			};
		});
	}
	return transformed
		.map((point) => ({ date: point.date, value: point.value * scale }))
		.filter((point) => point.date >= DISPLAY_START)
		.slice(-MAX_HISTORY_POINTS);
}

async function readFredSeries(fredId: string) {
	const url = `${FRED_CSV_URL}?id=${encodeURIComponent(fredId)}&cosd=${FETCH_START}`;
	const response = await fetch(url, {
		headers: {
			Accept: 'text/csv, text/plain;q=0.9',
			// FRED's edge WAF tarpits generic Worker requests; keep this descriptive UA.
			'User-Agent': 'kertin-blog/1.0 (macro dashboard; https://kertin-blog.kkertin1214.workers.dev)',
		},
		signal: AbortSignal.timeout(25_000),
	});
	if (!response.ok) throw new Error(`FRED responded with ${response.status} for ${fredId}.`);
	const text = await readTextLimited(response, MAX_RESPONSE_BYTES);
	return parseFredCsv(text, fredId);
}

async function mapLimited<T, R>(items: readonly T[], limit: number, load: (item: T) => Promise<R>): Promise<R[]> {
	const results = new Array<R>(items.length);
	let next = 0;
	async function worker() {
		for (;;) {
			const index = next;
			next += 1;
			if (index >= items.length) return;
			results[index] = await load(items[index]!);
		}
	}
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
	return results;
}

async function buildUsMacroDashboard(): Promise<UsMacroDashboardData> {
	const metrics = await mapLimited(US_MACRO_METRICS, FETCH_CONCURRENCY, async (descriptor): Promise<UsMacroMetric> => {
		const config = SERIES_CONFIG[descriptor.id];
		let points: MacroPoint[];
		try {
			points = await readFredSeries(descriptor.fredId);
		} catch (error) {
			throw new Error(`Could not load FRED series ${descriptor.fredId}: ${String(error)}`);
		}
		const history = transformUsMacroSeries(points, config.transform, config.scale ?? 1);
		const latest = history.at(-1);
		if (!latest) throw new Error(`FRED series ${descriptor.fredId} had no observations after transformation.`);
		return {
			id: descriptor.id,
			latest,
			previous: history.at(-2) ?? null,
			history,
		};
	});
	return {
		metrics,
		fetchedAt: new Date().toISOString(),
		latestObservation: metrics.map((metric) => metric.latest.date).sort().at(-1)!,
		source: 'FRED',
	};
}

/**
 * Serves actual released observations, not forecasts. FRED is read only on a
 * cache miss; the browser receives the normalized dashboard from the blog.
 */
export async function loadUsMacroDashboard(): Promise<UsMacroDashboardData> {
	return loadCachedResource<UsMacroDashboardData>('us-macro/v2', CACHE_SECONDS, buildUsMacroDashboard);
}
