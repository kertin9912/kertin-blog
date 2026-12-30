import {
	filterPublicMarketEvents,
	type MarketCalendarMarket,
	type MarketEvent,
} from '../../shared/marketPulse';
import type { Locale } from './locale';

export const FUTURES_TIME_ZONE = 'America/New_York';
export const EVENT_TIME_ZONE = 'Asia/Shanghai';

export type MarketSessionNote =
	| { kind: 'weekend' }
	| { kind: 'early-close' }
	| { kind: 'midday' }
	| { kind: 'maintenance' }
	| { kind: 'holiday'; holiday: string }
	| { kind: 'cme-hours'; holiday?: string; earlyClose?: boolean };

export type MarketSessionState = {
	status: 'open' | 'closed' | 'break';
	action: 'opens' | 'closes' | 'reopens';
	countdownMs: number;
	targetAt: Date;
	timeZone: string;
	note?: MarketSessionNote;
	breakKind?: 'lunch' | 'futures';
};

export type ClockParts = {
	hour: string;
	minute: string;
	second: string;
	date: string;
	zone: string;
};

const INTL_LOCALE: Record<Locale, string> = { en: 'en-US', zh: 'zh-CN', fr: 'fr-FR' };
const clockFormatters = new Map<string, Intl.DateTimeFormat>();
const clockDateFormatters = new Map<string, Intl.DateTimeFormat>();
const numericFormatters = new Map<string, Intl.DateTimeFormat>();
const dateTimeFormatters = new Map<string, Intl.DateTimeFormat>();

function clockFormatter(timeZone: string, intlLocale: string) {
	const key = `${intlLocale}|${timeZone}`;
	let formatter = clockFormatters.get(key);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat(intlLocale, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'short' });
		clockFormatters.set(key, formatter);
	}
	return formatter;
}

function clockDateFormatter(timeZone: string, intlLocale: string) {
	const key = `${intlLocale}|${timeZone}`;
	let formatter = clockDateFormatters.get(key);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat(intlLocale, { timeZone, weekday: 'short', month: 'short', day: 'numeric' });
		clockDateFormatters.set(key, formatter);
	}
	return formatter;
}

function numericFormatter(timeZone: string) {
	let formatter = numericFormatters.get(timeZone);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
		numericFormatters.set(timeZone, formatter);
	}
	return formatter;
}

function dateTimeFormatter(timeZone: string, intlLocale: string) {
	const key = `${intlLocale}|${timeZone}`;
	let formatter = dateTimeFormatters.get(key);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat(intlLocale, { timeZone, weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
		dateTimeFormatters.set(key, formatter);
	}
	return formatter;
}

export function zonedClockParts(now: Date, timeZone: string, locale: Locale): ClockParts {
	const intlLocale = INTL_LOCALE[locale];
	const parts = new Map(clockFormatter(timeZone, intlLocale).formatToParts(now).map(({ type, value }) => [type, value]));
	return {
		hour: parts.get('hour') ?? '--',
		minute: parts.get('minute') ?? '--',
		second: parts.get('second') ?? '--',
		date: clockDateFormatter(timeZone, intlLocale).format(now),
		zone: parts.get('timeZoneName') ?? timeZone,
	};
}

export function formatMarketDateTime(timestamp: number | Date, timeZone: string, locale: Locale) {
	const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
	return dateTimeFormatter(timeZone, INTL_LOCALE[locale]).format(date);
}

export function formatMarketEventDate(startsAt: string, locale: Locale) {
	return formatMarketDateTime(Date.parse(startsAt), EVENT_TIME_ZONE, locale);
}

function zonedNumericParts(now: Date, timeZone: string) {
	const parts = new Map(numericFormatter(timeZone).formatToParts(now).map(({ type, value }) => [type, value]));
	return { year: Number(parts.get('year')), month: Number(parts.get('month')), day: Number(parts.get('day')), hour: Number(parts.get('hour')), minute: Number(parts.get('minute')), second: Number(parts.get('second')) };
}

function dateKey({ year, month, day }: { year: number; month: number; day: number }) {
	return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function addDays(key: string, amount: number) {
	const [year, month, day] = key.split('-').map(Number);
	const next = new Date(Date.UTC(year, month - 1, day + amount));
	return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
}

function weekday(key: string) {
	const [year, month, day] = key.split('-').map(Number);
	return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function isWeekend(key: string) {
	return [0, 6].includes(weekday(key));
}

function zonedDateTimeToUtc(key: string, time: string, timeZone: string) {
	const [year, month, day] = key.split('-').map(Number);
	const [hour, minute] = time.split(':').map(Number);
	const desired = Date.UTC(year, month - 1, day, hour, minute);
	let timestamp = desired;
	for (let iteration = 0; iteration < 3; iteration += 1) {
		const actual = zonedNumericParts(new Date(timestamp), timeZone);
		const represented = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute, actual.second);
		timestamp += desired - represented;
	}
	return new Date(timestamp);
}

function sessionsForDate(market: MarketCalendarMarket, key: string) {
	if (isWeekend(key) || market.holidays[key]) return [];
	const earlyClose = market.halfDays[key];
	return earlyClose ? [{ open: market.sessions[0]!.open, close: earlyClose }] : market.sessions;
}

function makeState(
	now: Date,
	timeZone: string,
	status: MarketSessionState['status'],
	action: MarketSessionState['action'],
	targetAt: Date,
	note?: MarketSessionNote,
	breakKind?: MarketSessionState['breakKind'],
): MarketSessionState {
	return {
		status,
		action,
		countdownMs: Math.max(0, targetAt.getTime() - now.getTime()),
		targetAt,
		timeZone,
		...(note ? { note } : {}),
		...(breakKind ? { breakKind } : {}),
	};
}

export function marketState(now: Date, market: MarketCalendarMarket): MarketSessionState {
	const today = dateKey(zonedNumericParts(now, market.timeZone));
	const sessions = sessionsForDate(market, today);
	const todayNote: MarketSessionNote | undefined = market.holidays[today]
		? { kind: 'holiday', holiday: market.holidays[today]! }
		: isWeekend(today)
			? { kind: 'weekend' }
			: market.halfDays[today]
				? { kind: 'early-close' }
				: undefined;
	for (let index = 0; index < sessions.length; index += 1) {
		const session = sessions[index]!;
		const open = zonedDateTimeToUtc(today, session.open, market.timeZone);
		const close = zonedDateTimeToUtc(today, session.close, market.timeZone);
		if (now < open) return makeState(now, market.timeZone, 'closed', 'opens', open, todayNote);
		if (now < close) return makeState(now, market.timeZone, 'open', 'closes', close, todayNote);
		const nextSession = sessions[index + 1];
		if (nextSession) {
			const reopens = zonedDateTimeToUtc(today, nextSession.open, market.timeZone);
			if (now < reopens) return makeState(now, market.timeZone, 'break', 'reopens', reopens, { kind: 'midday' }, 'lunch');
		}
	}
	for (let offset = 1; offset <= 370; offset += 1) {
		const nextDate = addDays(today, offset);
		const nextSessions = sessionsForDate(market, nextDate);
		if (nextSessions.length > 0) {
			return makeState(now, market.timeZone, 'closed', 'opens', zonedDateTimeToUtc(nextDate, nextSessions[0]!.open, market.timeZone), todayNote);
		}
	}
	throw new Error(`No trading day found for ${market.code}`);
}

export function marketStateForCode(now: Date, code: MarketCalendarMarket['code'], markets: readonly MarketCalendarMarket[]) {
	const market = markets.find((candidate) => candidate.code === code);
	if (!market) throw new Error(`Unknown market: ${code}`);
	return marketState(now, market);
}

function nextFuturesOpen(now: Date, fromKey: string) {
	for (let offset = 0; offset <= 8; offset += 1) {
		const candidate = addDays(fromKey, offset);
		if (weekday(candidate) === 5 || weekday(candidate) === 6) continue;
		const open = zonedDateTimeToUtc(candidate, '18:00', FUTURES_TIME_ZONE);
		if (open > now) return open;
	}
	throw new Error('No CME Globex session found');
}

function futuresHolidayNote(nyse: MarketCalendarMarket, sessionDate: string): MarketSessionNote | undefined {
	if (nyse.holidays[sessionDate]) return { kind: 'cme-hours', holiday: nyse.holidays[sessionDate] };
	if (nyse.halfDays[sessionDate]) return { kind: 'cme-hours', earlyClose: true };
	return undefined;
}

/** CME equity-index futures trade Sun–Fri; NYSE calendar entries shorten the affected trade date. */
export function futuresMarketState(now: Date, nyse: MarketCalendarMarket): MarketSessionState {
	const today = dateKey(zonedNumericParts(now, FUTURES_TIME_ZONE));
	const day = weekday(today);
	const todayOpen = zonedDateTimeToUtc(today, '18:00', FUTURES_TIME_ZONE);
	if (day === 6 || (day === 0 && now < todayOpen)) {
		return makeState(now, FUTURES_TIME_ZONE, 'closed', 'opens', nextFuturesOpen(now, today), day === 6 ? { kind: 'weekend' } : undefined);
	}

	// Each trade date opens at 18:00 ET on the preceding calendar day. After
	// 18:00 Sunday through Thursday, use the next date's close and holiday rules.
	const sessionDate = day === 5 ? today : now >= todayOpen ? addDays(today, 1) : today;
	const note = futuresHolidayNote(nyse, sessionDate);
	const closeTime = note ? '13:00' : '17:00';
	const close = zonedDateTimeToUtc(sessionDate, closeTime, FUTURES_TIME_ZONE);
	if (now < close) return makeState(now, FUTURES_TIME_ZONE, 'open', 'closes', close, note);
	if (day === 5) return makeState(now, FUTURES_TIME_ZONE, 'closed', 'opens', nextFuturesOpen(now, addDays(today, 1)), { kind: 'weekend' });
	const reopens = todayOpen > now ? todayOpen : nextFuturesOpen(now, addDays(today, 1));
	return makeState(now, FUTURES_TIME_ZONE, 'break', 'reopens', reopens, note ?? (todayOpen > now ? { kind: 'maintenance' } : undefined), 'futures');
}

export function formatMarketCountdown(milliseconds: number) {
	const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
	const days = Math.floor(totalSeconds / 86400);
	const hours = Math.floor((totalSeconds % 86400) / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	const clock = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
	return days > 0 ? `${days}d ${clock}` : clock;
}

export function upcomingMarketEvents(now: number, events: readonly MarketEvent[]) {
	return filterPublicMarketEvents(events)
		.filter((event) => Date.parse(event.startsAt) > now)
		.sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt));
}
