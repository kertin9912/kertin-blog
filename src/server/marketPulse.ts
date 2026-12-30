import {
	filterPublicMarketEvents,
	isMarketCalendarData,
	isMarketEventsData,
	type MarketCalendarData,
	type MarketEventsData,
} from '../shared/marketPulse';
import { loadCachedResource } from './resourceCache';

const ASIDE_ORIGIN = 'https://aside.kkertin1214.workers.dev';
const SESSIONS_CACHE_SECONDS = 10 * 60;
const EVENTS_CACHE_SECONDS = 5 * 60;

function asideToken(env: Pick<Env, 'ASIDE_SYNC_SECRET'>) {
	const token = typeof env.ASIDE_SYNC_SECRET === 'string' ? env.ASIDE_SYNC_SECRET.trim() : '';
	if (!token) throw new Error('The market source is not configured.');
	return token;
}

async function fetchAsideJson(env: Pick<Env, 'ASIDE' | 'ASIDE_SYNC_SECRET'>, path: string, query?: Record<string, string>): Promise<unknown> {
	const url = new URL(path, ASIDE_ORIGIN);
	for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, value);
	const response = await env.ASIDE.fetch(new Request(url, {
		headers: { Accept: 'application/json', Authorization: `Bearer ${asideToken(env)}` },
		signal: AbortSignal.timeout(20_000),
	}));
	if (!response.ok) throw new Error(`The market source responded with ${response.status}.`);
	return response.json<unknown>();
}

export async function loadMarketSessions(env: Pick<Env, 'ASIDE' | 'ASIDE_SYNC_SECRET'>): Promise<MarketCalendarData> {
	return loadCachedResource<MarketCalendarData>('market-pulse/sessions', SESSIONS_CACHE_SECONDS, async () => {
		const payload = await fetchAsideJson(env, '/api/internal/market-calendar');
		if (!isMarketCalendarData(payload)) throw new Error('The market source returned an incomplete calendar.');
		return { markets: payload.markets };
	});
}

export async function loadMarketEvents(env: Pick<Env, 'ASIDE' | 'ASIDE_SYNC_SECRET'>): Promise<MarketEventsData> {
	return loadCachedResource<MarketEventsData>('market-pulse/events', EVENTS_CACHE_SECONDS, async () => {
		const payload = await fetchAsideJson(env, '/api/internal/market-events', {
			from: new Date(Date.now() - 60_000).toISOString(),
		});
		if (!isMarketEventsData(payload)) throw new Error('The market source returned incomplete events.');
		return { events: filterPublicMarketEvents(payload.events) };
	});
}
