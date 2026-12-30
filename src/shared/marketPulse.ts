export const MARKET_EVENT_CATEGORIES = ['inflation', 'employment', 'fed', 'central-bank', 'earnings', 'product'] as const;
export type MarketEventCategory = (typeof MARKET_EVENT_CATEGORIES)[number];

export type MarketEvent = {
	id: string;
	title: string;
	detail: string;
	startsAt: string;
	sourceUrl?: string;
	category: MarketEventCategory;
	badge?: string;
	marketCapUsd?: number;
};

export type MarketCalendarMarket = {
	city: string;
	code: 'NYSE' | 'LSE' | 'HKEX';
	timeZone: string;
	sessions: Array<{ open: string; close: string }>;
	holidays: Record<string, string>;
	halfDays: Record<string, string | null>;
};

export type MarketCalendarData = {
	markets: MarketCalendarMarket[];
	stale?: boolean;
};

export type MarketEventsData = {
	events: MarketEvent[];
	stale?: boolean;
};

const CLOCK_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/u;
const MARKET_CODES = ['NYSE', 'LSE', 'HKEX'];

function isRecord(value: unknown): value is Record<string, unknown> {
	return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isOptionalStale(value: unknown) {
	return value === undefined || typeof value === 'boolean';
}

function isStringRecord(value: unknown): value is Record<string, string> {
	return isRecord(value) && Object.values(value).every((item) => typeof item === 'string');
}

function isHalfDayRecord(value: unknown) {
	return isRecord(value) && Object.values(value).every((item) => item === null || typeof item === 'string');
}

function isMarketCalendarMarket(value: unknown): value is MarketCalendarMarket {
	if (!isRecord(value) || typeof value.city !== 'string' || typeof value.code !== 'string' || !MARKET_CODES.includes(value.code)
		|| typeof value.timeZone !== 'string' || !Array.isArray(value.sessions) || value.sessions.length === 0
		|| !isStringRecord(value.holidays) || !isHalfDayRecord(value.halfDays)) return false;
	return value.sessions.every((session) => isRecord(session)
		&& typeof session.open === 'string' && CLOCK_TIME.test(session.open)
		&& typeof session.close === 'string' && CLOCK_TIME.test(session.close));
}

export function isMarketCalendarData(value: unknown): value is MarketCalendarData {
	return isRecord(value) && Array.isArray(value.markets) && value.markets.length > 0
		&& value.markets.every(isMarketCalendarMarket) && isOptionalStale(value.stale);
}

export function isMarketEvent(value: unknown): value is MarketEvent {
	if (!isRecord(value) || typeof value.id !== 'string' || !value.id
		|| typeof value.title !== 'string' || typeof value.detail !== 'string'
		|| typeof value.startsAt !== 'string' || !Number.isFinite(Date.parse(value.startsAt))
		|| typeof value.category !== 'string' || !(MARKET_EVENT_CATEGORIES as readonly string[]).includes(value.category)
		|| (value.sourceUrl !== undefined && typeof value.sourceUrl !== 'string')
		|| (value.badge !== undefined && typeof value.badge !== 'string')
		|| (value.marketCapUsd !== undefined && (typeof value.marketCapUsd !== 'number' || !Number.isFinite(value.marketCapUsd)))) return false;
	return true;
}

export function isMarketEventsData(value: unknown): value is MarketEventsData {
	return isRecord(value) && Array.isArray(value.events) && value.events.every(isMarketEvent) && isOptionalStale(value.stale);
}

/**
 * The blog intentionally omits Aside's recurring mainland-China payday event
 * from its public countdown. All other market events remain visible.
 */
export function isPublicMarketEvent(event: MarketEvent) {
	const id = event.id.trim().toLowerCase();
	const badge = (event.badge ?? '').trim().toUpperCase();
	return id !== 'monthly-payday' && !id.startsWith('monthly-payday-')
		&& badge !== 'PAYDAY' && event.title.trim().toLowerCase() !== 'payday';
}

export function filterPublicMarketEvents(events: readonly MarketEvent[]) {
	return events.filter(isPublicMarketEvent);
}
