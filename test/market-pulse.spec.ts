import { describe, expect, it } from 'vitest';
import type { MarketCalendarMarket, MarketEvent } from '../src/shared/marketPulse';
import {
	futuresMarketState,
	formatMarketCountdown,
	formatMarketEventDate,
	marketState,
	upcomingMarketEvents,
	zonedClockParts,
} from '../src/client/lib/marketPulse';

const nyse: MarketCalendarMarket = {
	city: 'New York',
	code: 'NYSE',
	timeZone: 'America/New_York',
	sessions: [{ open: '09:30', close: '16:00' }],
	holidays: { '2026-11-26': 'Thanksgiving Day', '2026-12-25': 'Christmas Day' },
	halfDays: { '2026-11-27': '13:00' },
};

const hkex: MarketCalendarMarket = {
	city: 'Hong Kong',
	code: 'HKEX',
	timeZone: 'Asia/Hong_Kong',
	sessions: [{ open: '09:30', close: '12:00' }, { open: '13:00', close: '16:00' }],
	holidays: {},
	halfDays: {},
};

const claim: MarketEvent = {
	id: 'claims',
	title: 'US Initial Jobless Claims',
	detail: 'Weekly claims',
	startsAt: '2026-12-31T13:30:00.000Z',
	category: 'employment',
	badge: 'CLAIMS',
};

describe('market session state', () => {
	it('distinguishes pre-open, open and after-close sessions on a regular NYSE day', () => {
		const beforeOpen = marketState(new Date('2026-12-29T14:00:00.000Z'), nyse);
		expect(beforeOpen).toMatchObject({ status: 'closed', action: 'opens', countdownMs: 30 * 60_000 });
		expect(beforeOpen.targetAt.toISOString()).toBe('2026-12-29T14:30:00.000Z');

		const open = marketState(new Date('2026-12-29T15:00:00.000Z'), nyse);
		expect(open).toMatchObject({ status: 'open', action: 'closes', countdownMs: 6 * 60 * 60_000 });
		expect(open.targetAt.toISOString()).toBe('2026-12-29T21:00:00.000Z');

		const afterClose = marketState(new Date('2026-12-29T22:00:00.000Z'), nyse);
		expect(afterClose).toMatchObject({ status: 'closed', action: 'opens' });
		expect(afterClose.targetAt.toISOString()).toBe('2026-12-30T14:30:00.000Z');
	});

	it('marks the HKEX lunch break and the next reopening time', () => {
		const lunch = marketState(new Date('2026-12-29T04:00:00.000Z'), hkex);
		expect(lunch).toMatchObject({ status: 'break', action: 'reopens', breakKind: 'lunch', note: { kind: 'midday' } });
		expect(lunch.targetAt.toISOString()).toBe('2026-12-29T05:00:00.000Z');
		expect(lunch.countdownMs).toBe(60 * 60_000);

		const morning = marketState(new Date('2026-12-29T02:00:00.000Z'), hkex);
		expect(morning).toMatchObject({ status: 'open', action: 'closes' });
		expect(morning.targetAt.toISOString()).toBe('2026-12-29T04:00:00.000Z');
	});

	it('skips exchange holidays and weekends when finding the next open', () => {
		const christmas = marketState(new Date('2026-12-25T15:00:00.000Z'), nyse);
		expect(christmas).toMatchObject({ status: 'closed', action: 'opens', note: { kind: 'holiday', holiday: 'Christmas Day' } });
		expect(christmas.targetAt.toISOString()).toBe('2026-12-28T14:30:00.000Z');

		const earlyCloseDay = marketState(new Date('2026-11-27T18:00:00.000Z'), nyse);
		expect(earlyCloseDay).toMatchObject({ status: 'closed', action: 'opens', note: { kind: 'early-close' } });
		expect(earlyCloseDay.targetAt.toISOString()).toBe('2026-11-30T14:30:00.000Z');
	});

	it('tracks CME Globex hours, Friday-to-Sunday closes, maintenance and holiday hours', () => {
		const fridayClose = futuresMarketState(new Date('2026-12-25T23:00:00.000Z'), nyse);
		expect(fridayClose).toMatchObject({ status: 'closed', action: 'opens', note: { kind: 'weekend' } });
		expect(fridayClose.targetAt.toISOString()).toBe('2026-12-27T23:00:00.000Z');

		const mondayMorning = futuresMarketState(new Date('2026-12-28T15:00:00.000Z'), nyse);
		expect(mondayMorning).toMatchObject({ status: 'open', action: 'closes' });
		expect(mondayMorning.targetAt.toISOString()).toBe('2026-12-28T22:00:00.000Z');

		const maintenance = futuresMarketState(new Date('2026-12-28T22:30:00.000Z'), nyse);
		expect(maintenance).toMatchObject({ status: 'break', action: 'reopens', breakKind: 'futures', note: { kind: 'maintenance' } });
		expect(maintenance.targetAt.toISOString()).toBe('2026-12-28T23:00:00.000Z');

		const holidayHours = futuresMarketState(new Date('2026-12-25T16:00:00.000Z'), nyse);
		expect(holidayHours).toMatchObject({ status: 'open', action: 'closes', note: { kind: 'cme-hours', holiday: 'Christmas Day' } });
		expect(holidayHours.targetAt.toISOString()).toBe('2026-12-25T18:00:00.000Z');
	});

	it('formats localized clocks, event dates and countdown durations', () => {
		const now = new Date('2026-12-29T14:30:05.000Z');
		expect(zonedClockParts(now, nyse.timeZone, 'en').hour).toBe('09');
		expect(zonedClockParts(now, nyse.timeZone, 'zh').date).toContain('12月29日');
		expect(zonedClockParts(now, nyse.timeZone, 'fr').date).toContain('29');
		expect(formatMarketEventDate('2026-12-31T08:00:00.000Z', 'en')).toContain('Dec 31');
		expect(formatMarketEventDate('2026-12-31T08:00:00.000Z', 'zh')).toContain('12月31日');
		expect(formatMarketCountdown(0)).toBe('00:00:00');
		expect(formatMarketCountdown(90_000)).toBe('00:01:30');
		expect(formatMarketCountdown(90_061_000)).toBe('1d 01:01:01');
	});
});

describe('public market events', () => {
	it('sorts upcoming events and removes Payday defensively in the browser', () => {
		const now = Date.parse('2026-12-30T12:00:00.000Z');
		const events: MarketEvent[] = [
			{ ...claim, id: 'later', startsAt: '2027-01-02T13:30:00.000Z' },
			{ ...claim, id: 'past', startsAt: '2026-12-29T13:30:00.000Z' },
			claim,
			{ ...claim, id: 'monthly-payday-2026-12', title: 'Payday', badge: 'PAYDAY', category: 'product' },
			{ ...claim, id: 'paycheck', title: 'Paycheck', startsAt: '2026-12-31T09:00:00.000Z' },
		];
		expect(upcomingMarketEvents(now, events).map((event) => event.id)).toEqual(['paycheck', 'claims', 'later']);
	});
});
