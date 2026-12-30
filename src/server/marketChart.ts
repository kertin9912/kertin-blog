import {
	MARKET_RETURN_BOUNDARIES,
	type MarketChartData,
	type MarketContext,
	type MarketContextReturn,
	type MarketSymbol,
} from '../shared/marketChart';

const SOURCE_URL = 'https://aside.kkertin1214.workers.dev/api/internal/market-chart';
const CACHE_SECONDS = 10 * 60;
const RETENTION_SECONDS = 24 * 60 * 60;
const CHART_POINTS = 1_300;
const DAY_MS = 24 * 60 * 60 * 1000;

type HistoryPoint = {
	date: string;
	close: number;
	high: number;
};

type AsideMarketChartPayload = {
	symbol?: unknown;
	name?: unknown;
	points?: unknown;
	asOf?: unknown;
	fetchedAt?: unknown;
	stale?: unknown;
};

function cacheKey(symbol: MarketSymbol) {
	return new Request(`https://kertin-blog.invalid/market/chart/${symbol.toLowerCase()}/v2`);
}

function finitePositive(value: unknown) {
	const number = Number(value);
	return Number.isFinite(number) && number > 0 ? number : null;
}

function isIsoDate(value: string) {
	if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
	const time = Date.parse(`${value}T00:00:00Z`);
	return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function calendarDays(later: string, earlier: string) {
	return Math.max(0, Math.round((Date.parse(`${later}T00:00:00Z`) - Date.parse(`${earlier}T00:00:00Z`)) / DAY_MS));
}

function returnSince(points: HistoryPoint[], latestClose: number, startDate: string, asOf: string): MarketContextReturn {
	const baseline = points.findLast((point) => point.date < startDate)?.close ?? null;
	return {
		percent: baseline === null ? null : (latestClose / baseline - 1) * 100,
		days: calendarDays(asOf, startDate),
	};
}

/**
 * Mirrors Aside's market context: the ATH uses split-adjusted intraday highs,
 * and each leadership return uses the last close strictly before the boundary.
 * Days are measured to the latest trading date shown by the chart.
 */
export function buildMarketContext(points: HistoryPoint[], asOf: string): MarketContext {
	const usable = points
		.filter((point) => isIsoDate(point.date) && Number.isFinite(point.close) && point.close > 0)
		.map((point) => ({
			date: point.date,
			close: point.close,
			high: Number.isFinite(point.high) && point.high > 0 ? Math.max(point.high, point.close) : point.close,
		}))
		.sort((left, right) => left.date.localeCompare(right.date));
	const latest = usable.at(-1);
	if (!latest) {
		return {
			athPrice: null,
			athDate: null,
			daysSinceAth: null,
			drawdownPercent: null,
			warsh: { percent: null, days: null },
			trumpSecondTerm: { percent: null, days: null },
		};
	}
	let highest: HistoryPoint | null = null;
	for (const point of usable) {
		if (point.date > asOf) continue;
		if (!highest || point.high > highest.high || (point.high === highest.high && point.date > highest.date)) {
			highest = point;
		}
	}
	const athPrice = highest?.high ?? null;
	const drawdownPercent = athPrice === null ? null : Math.min(0, (latest.close / athPrice - 1) * 100);
	return {
		athPrice,
		athDate: highest?.date ?? null,
		daysSinceAth: highest ? calendarDays(asOf, highest.date) : null,
		drawdownPercent,
		warsh: returnSince(usable, latest.close, MARKET_RETURN_BOUNDARIES.warsh, asOf),
		trumpSecondTerm: returnSince(usable, latest.close, MARKET_RETURN_BOUNDARIES.trumpSecondTerm, asOf),
	};
}

function normalizeAsidePoints(payload: AsideMarketChartPayload): HistoryPoint[] {
	if (!Array.isArray(payload.points)) throw new Error('The market source returned no history.');
	const byDate = new Map<string, HistoryPoint>();
	for (const raw of payload.points) {
		if (!raw || typeof raw !== 'object') continue;
		const record = raw as Record<string, unknown>;
		const date = typeof record.date === 'string' ? record.date : '';
		const close = finitePositive(record.close);
		if (!isIsoDate(date) || close === null) continue;
		const high = finitePositive(record.high);
		const existing = byDate.get(date);
		const point = { date, close, high: high === null ? close : Math.max(high, close) };
		if (!existing || point.high >= existing.high) byDate.set(date, point);
	}
	const points = [...byDate.values()].sort((left, right) => left.date.localeCompare(right.date));
	if (points.length === 0) throw new Error('The market source returned no usable history.');
	return points;
}

/**
 * Reads a cached slice of Aside's full split-adjusted daily history. The full
 * 5,000-bar response is used to compute ATH and leadership returns, then only
 * the latest 1,300 closes are sent to the browser for the chart.
 */
export async function loadMarketChart(env: Pick<Env, 'ASIDE_SYNC_SECRET' | 'ASIDE'>, symbol: MarketSymbol): Promise<MarketChartData> {
	const cache = typeof caches === 'undefined' ? null : await caches.open('kertin-market');
	const key = cacheKey(symbol);
	let cached: MarketChartData | null = null;
	if (cache) {
		const hit = await cache.match(key);
		if (hit) cached = await hit.json<MarketChartData>().catch(() => null);
		if (cached && Date.now() - Date.parse(cached.fetchedAt) < CACHE_SECONDS * 1000) return cached;
	}

	const token = typeof env.ASIDE_SYNC_SECRET === 'string' ? env.ASIDE_SYNC_SECRET.trim() : '';
	if (!token) throw new Error('The market source is not configured.');
	try {
		const url = new URL(SOURCE_URL);
		url.searchParams.set('symbol', symbol);
		const response = await env.ASIDE.fetch(new Request(url, {
			headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
			signal: AbortSignal.timeout(20_000),
		}));
		if (!response.ok) throw new Error(`The market source responded with ${response.status}.`);
		const payload = await response.json<AsideMarketChartPayload>();
		if (!payload || payload.symbol !== symbol) throw new Error('The market source returned an incomplete chart.');
		const points = normalizeAsidePoints(payload);
		const latestDate = points[points.length - 1]!.date;
		const asOf = typeof payload.asOf === 'string' && isIsoDate(payload.asOf) ? payload.asOf : latestDate;
		const context = buildMarketContext(points, asOf);
		const data: MarketChartData = {
			symbol,
			name: typeof payload.name === 'string' ? payload.name : symbol,
			currency: 'USD',
			points: points.slice(-CHART_POINTS).map(({ date, close }) => ({ date, close })),
			asOf,
			fetchedAt: typeof payload.fetchedAt === 'string' ? payload.fetchedAt : new Date().toISOString(),
			source: 'Twelve Data',
			context,
			stale: payload.stale === true,
		};
		if (cache) {
			await cache.put(key, new Response(JSON.stringify(data), {
				headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${RETENTION_SECONDS}` },
			}));
		}
		return data;
	} catch (error) {
		if (cached) return { ...cached, stale: true };
		throw error;
	}
}
