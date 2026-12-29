import type { MarketChartData, MarketSymbol } from '../shared/marketChart';

const SOURCE_URL = 'https://aside.kkertin1214.workers.dev/api/internal/market-chart';
const CACHE_SECONDS = 10 * 60;
const RETENTION_SECONDS = 24 * 60 * 60;

function cacheKey(symbol: MarketSymbol) {
	return new Request(`https://kertin-blog.invalid/market/chart/${symbol.toLowerCase()}/v1`);
}

/**
 * Reads a small, cached slice of Aside's Twelve Data price history. The browser
 * never receives the shared secret, and the blog Worker keeps its own short cache.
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
		const payload = await response.json<MarketChartData>();
		if (!payload || payload.symbol !== symbol || !Array.isArray(payload.points) || payload.points.length === 0) {
			throw new Error('The market source returned an incomplete chart.');
		}
		const data: MarketChartData = { ...payload, symbol, stale: payload.stale === true };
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
