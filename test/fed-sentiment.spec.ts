import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import app from '../src/server/index';
import seed from '../src/server/fedSentimentSeed.json';
import {
	FED_ALL_PARTICIPANTS,
	FED_FLOW_WINDOW_DAYS,
	FED_FORMER_PARTICIPANTS,
	FED_PARTICIPANTS,
	FED_WEIGHTS,
	FED_WEIGHTING,
	FOMC_DECISION_DATES,
	addFedDays,
	buildFedTrend,
	fedParticipantRoleAt,
	fedScoreBand,
	fedTrendIsStale,
	fedParticipantWeight,
	filterFedRange,
	type FedParticipantId,
	type FedVenue,
} from '../src/shared/fedSentiment';

function fedDatabase() {
	const sqlite = new DatabaseSync(':memory:');
	sqlite.exec(readFileSync(new URL('../migrations/0004_fed_sentiment.sql', import.meta.url), 'utf8'));
	sqlite.exec(readFileSync(new URL('../migrations/0005_fed_sentiment_testimony.sql', import.meta.url), 'utf8'));
	sqlite.exec(readFileSync(new URL('../migrations/0006_fed_sentiment_fomc_statement.sql', import.meta.url), 'utf8'));
	const prepare = (query: string) => {
		let args: unknown[] = [];
		const native = sqlite.prepare(query);
		const statement = {
			bind(...values: unknown[]) {
				args = values.map((value) => (value === undefined ? null : value));
				return statement;
			},
			async first<T>(column?: string) {
				const row = native.get(...(args as never[])) as Record<string, unknown> | undefined;
				if (!row) return null;
				return (column ? row[column] : row) as T;
			},
			async all<T>() {
				return { results: native.all(...(args as never[])) as T[], success: true };
			},
			async run() {
				const result = native.run(...(args as never[]));
				return {
					success: true,
					results: [],
					meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid), duration: 0, size_after: 0, rows_read: 0, rows_written: Number(result.changes) },
				};
			},
		};
		return statement;
	};
	const db = {
		prepare,
		async batch(statements: Array<{ run: () => Promise<unknown> }>) {
			for (const statement of statements) await statement.run();
			return [];
		},
	} as unknown as D1Database;
	return { db, sqlite };
}

describe('Fed sentiment continuous index math', () => {
	it('builds a continuous daily 0–100 index with all Aside-style diagnostics', () => {
		const trend = buildFedTrend([
			{ participantId: 'jefferson', date: '2026-01-01', score: 40 },
			{ participantId: 'williams', date: '2026-01-03', score: 60 },
			{ participantId: 'jefferson', date: '2026-01-05', score: 80 },
		], { meetings: ['2026-01-02', '2026-01-06'], flowWindowDays: 3 });
		expect(trend).not.toBeNull();
		expect(trend!.asOf).toBe('2026-01-05');
		expect(trend!.series).toEqual([
			{ date: '2026-01-01', index: 40 },
			{ date: '2026-01-02', index: 40 },
			{ date: '2026-01-03', index: 50 },
			{ date: '2026-01-04', index: 50 },
			{ date: '2026-01-05', index: 70 },
		]);
		expect(trend!.index).toBe(70);
		expect(trend!.dispersion).toBe(10);
		expect(trend!.flow).toBe(70);
		expect(trend!.lastMeeting).toBe('2026-01-02');
		expect(trend!.nextMeeting).toBe('2026-01-06');
		expect(trend!.changeSinceLastMeeting).toBe(30);
		expect(trend!.participantCount).toBe(2);
		expect(buildFedTrend([])).toBeNull();
	});

	it('removes former officials from the panel when their term ends', () => {
		const trend = buildFedTrend([
			{ participantId: 'brainard', date: '2020-01-01', score: 20 },
			{ participantId: 'bowman', date: '2020-01-01', score: 40 },
			{ participantId: 'kugler', date: '2024-01-01', score: 80 },
			{ participantId: 'bowman', date: '2025-09-01', score: 60 },
		]);
		expect(trend).not.toBeNull();
		const at = (date: string) => trend!.series.find((point) => point.date === date);
		expect(at('2020-01-01')).toEqual({ date: '2020-01-01', index: 30 });
		expect(at('2023-02-18')?.index).toBe(30);
		expect(at('2023-02-19')?.index).toBe(40);
		expect(at('2023-12-31')?.index).toBe(40);
		expect(at('2024-01-01')?.index).toBe(60);
		expect(at('2025-08-08')?.index).toBe(60);
		expect(at('2025-08-09')?.index).toBe(40);
		expect(at('2025-09-01')?.index).toBe(60);
		expect(trend!.participantCount).toBe(1);
	});

	it('gives the sitting chair more weight than every other active participant combined', () => {
		const trend = buildFedTrend([
			{ participantId: 'warsh', date: '2026-12-01', score: 80 },
			{ participantId: 'jefferson', date: '2026-12-01', score: 50 },
			{ participantId: 'williams', date: '2026-12-01', score: 50 },
		]);
		expect(trend).not.toBeNull();
		expect(trend!.index).toBe(79.7);
		expect(trend!.flow).toBe(79.7);
		expect(trend!.participantCount).toBe(3);
		expect(fedParticipantWeight('warsh', '2026-12-01')).toBe(FED_WEIGHTS.chair);
		expect(fedParticipantWeight('warsh', '2026-12-01')).toBeGreaterThan(
			fedParticipantWeight('jefferson', '2026-12-01') + fedParticipantWeight('williams', '2026-12-01'),
		);
	});

	it('uses each year’s official regional voting rotation rather than today’s roster', () => {
		expect(fedParticipantWeight('harker', '2020-06-01')).toBe(1);
		expect(fedParticipantWeight('evans', '2021-06-01')).toBe(1);
		expect(fedParticipantWeight('bullard', '2022-08-26')).toBe(1);
		expect(fedParticipantWeight('goolsbee', '2023-06-01')).toBe(1);
		expect(fedParticipantWeight('musalem', '2025-06-01')).toBe(1);
		expect(fedParticipantWeight('paulson', '2026-12-18')).toBe(1);
		expect(fedParticipantWeight('daly', '2026-12-18')).toBe(0.5);
		expect(fedParticipantWeight('barkin', '2026-12-18')).toBe(0.5);
		expect(fedParticipantWeight('venable', '2026-12-18')).toBe(0.5);
		expect(fedParticipantWeight('montgomery', '2022-03-01')).toBe(0.5);
		expect(fedParticipantWeight('williams', '2020-06-01')).toBe(1);
		expect(fedParticipantWeight('powell', '2022-08-26')).toBe(FED_WEIGHTS.chair);
		expect(fedParticipantWeight('powell', '2026-12-18')).toBe(1);
		expect(fedParticipantWeight('warsh', '2026-12-18')).toBe(FED_WEIGHTS.chair);
		expect(fedParticipantRoleAt('powell', '2022-08-26')).toBe('chair');
		expect(fedParticipantRoleAt('powell', '2026-12-18')).toBe('governor');
		expect(fedParticipantRoleAt('jefferson', '2023-01-01')).toBe('governor');
		expect(fedParticipantRoleAt('jefferson', '2024-01-01')).toBe('viceChair');
	});

	it('makes the chair outweigh the current 19-person panel', () => {
		const weights = FED_PARTICIPANTS.map((participant) => fedParticipantWeight(participant.id, '2026-12-18'));
		const chair = fedParticipantWeight('warsh', '2026-12-18');
		const total = weights.reduce((sum, weight) => sum + weight, 0);
		expect(FED_WEIGHTS).toEqual({ chair: 200, otherVoter: 1, nonVoter: 0.5 });
		expect(FED_WEIGHTING.chair).toBe(200);
		expect(FED_WEIGHTING.invariant).toContain('200');
		expect(chair).toBe(200);
		expect(chair).toBeGreaterThan(total - chair);
	});

	it('uses the configured 30-day flow window and the official FOMC calendar anchors', () => {
		const asOf = '2026-12-18';
		const cutoff = addFedDays(asOf, -(FED_FLOW_WINDOW_DAYS - 1));
		expect(cutoff).toBe('2026-11-19');
		expect(FOMC_DECISION_DATES).toContain('2026-12-09');
		expect(FOMC_DECISION_DATES).toContain('2027-01-27');
		expect(FOMC_DECISION_DATES[0]).toBe('2020-01-29');
		expect(FOMC_DECISION_DATES).toContain('2025-12-10');
		expect(FOMC_DECISION_DATES).not.toContain('2025-08-22');
		const trend = buildFedTrend(seed.signals.map(({ date, participantId, score }) => ({
			date,
			participantId: participantId as FedParticipantId,
			score,
		})));
		expect(trend?.lastMeeting).toBe('2026-12-09');
		expect(trend?.nextMeeting).toBe('2027-01-27');
	});

	it('flags only readings more than thirty days old as stale', () => {
		expect(fedTrendIsStale('2026-01-05', Date.parse('2026-02-04T00:00:00Z'))).toBe(false);
		expect(fedTrendIsStale('2026-01-05', Date.parse('2026-02-05T00:00:00Z'))).toBe(true);
		expect(fedTrendIsStale('2026-12-18', Date.parse('2026-12-31T03:25:24Z'))).toBe(false);
	});

	it('filters date windows without mutating the input', () => {
		const signals = [
			{ id: 'a', date: '2026-01-01' },
			{ id: 'b', date: '2026-03-02' },
			{ id: 'c', date: '2026-03-31' },
		];
		expect(filterFedRange(signals, 'all', '2026-03-31').map((signal) => signal.id)).toEqual(['a', 'b', 'c']);
		expect(filterFedRange(signals, '90d', '2026-03-31').map((signal) => signal.id)).toEqual(['a', 'b', 'c']);
		expect(filterFedRange(signals, '30d', '2026-03-31').map((signal) => signal.id)).toEqual(['b', 'c']);
	});

	it('maps scores to five readable bands and exposes the complete 2026 roster', () => {
		expect(fedScoreBand(0)).toBe('strong-dovish');
		expect(fedScoreBand(19)).toBe('strong-dovish');
		expect(fedScoreBand(20)).toBe('dovish');
		expect(fedScoreBand(39)).toBe('dovish');
		expect(fedScoreBand(40)).toBe('neutral');
		expect(fedScoreBand(59)).toBe('neutral');
		expect(fedScoreBand(60)).toBe('hawkish');
		expect(fedScoreBand(79)).toBe('hawkish');
		expect(fedScoreBand(80)).toBe('strong-hawkish');
		expect(fedScoreBand(100)).toBe('strong-hawkish');
		expect(FED_PARTICIPANTS).toHaveLength(19);
		expect(new Set(FED_PARTICIPANTS.map((participant) => participant.id)).size).toBe(19);
		expect(FED_PARTICIPANTS.filter((participant) => participant.voting === 'voter')).toHaveLength(12);
		expect(FED_PARTICIPANTS.filter((participant) => participant.voting === 'alternate')).toHaveLength(4);
		expect(FED_PARTICIPANTS.filter((participant) => participant.voting === 'participant')).toHaveLength(3);
		expect(FED_FORMER_PARTICIPANTS).toHaveLength(18);
		expect(FED_ALL_PARTICIPANTS).toHaveLength(37);
		expect(new Set(FED_ALL_PARTICIPANTS.map((participant) => participant.id)).size).toBe(37);
	});
});

describe('Fed sentiment seed', () => {
	it('keeps every participant with a reading, every evidence format, and no report above medium confidence', () => {
		expect(seed.signals).toHaveLength(847);
		expect(new Set(seed.signals.map((signal) => signal.participantId)).size).toBe(32);
		expect(seed.reviewed).toBe(1519);
		expect(seed.excluded).toBe(672);
		expect(seed.signals.filter((signal) => signal.sourceKind === 'official')).toHaveLength(837);
		expect(seed.signals.filter((signal) => signal.sourceKind === 'media')).toHaveLength(10);
		expect(seed.signals.filter((signal) => signal.evidence === 'full-text')).toHaveLength(802);
		expect(seed.signals.filter((signal) => signal.evidence === 'report')).toHaveLength(45);
		expect(new Set(seed.signals.map((signal) => signal.venue))).toEqual(new Set(['speech', 'press-conference', 'fomc-statement', 'testimony', 'television', 'podcast', 'panel', 'message', 'written-post']));
		for (const signal of seed.signals) {
			expect(signal.score).toBeGreaterThanOrEqual(0);
			expect(signal.score).toBeLessThanOrEqual(100);
			expect(signal.sourceUrl).toMatch(/^https:\/\//u);
			expect(signal.quotes.length).toBeGreaterThan(0);
			expect(signal.quotes.every((quote) => quote.en && quote.zh && quote.fr)).toBe(true);
			expect(signal.analysis.en.summary.length).toBeGreaterThan(40);
			expect(signal.analysis.zh.depth.length).toBeGreaterThan(60);
			expect(signal.analysis.fr.depth.length).toBeGreaterThan(60);
			if (signal.evidence === 'report') expect(['medium', 'low']).toContain(signal.confidence);
		}
		expect(seed.signals[0]!.date).toBe('2020-01-03');
		expect(seed.signals.at(-1)!.date).toBe('2026-12-18');
	});

	it('does not present third-person summaries as quotes for Bullard or Collins', () => {
		const reportedSpeech = /\b(?:he|she|Bullard|Collins)\s+(?:said|says|noted|added|explained|argued|stressed|emphasized|pointed out|reiterated|acknowledged|warned|suggested|discussed|spoke|delivered|provided|shared|highlighted)\b|,\s*(?:he|she|Bullard|Collins)\s+(?:said|added|noted|explained|argued|stressed|emphasized|continued|remarked)\b|St\. Louis Fed President/u;
		for (const signal of seed.signals) {
			if (signal.participantId !== 'bullard' && signal.participantId !== 'collins') continue;
			for (const quote of signal.quotes) expect(quote.en).not.toMatch(reportedSpeech);
		}
	});

	it('includes official FOMC statements and reproduces the extreme policy anchors', () => {
		const statements = seed.signals.filter((signal) => signal.venue === 'fomc-statement');
		expect(statements).toHaveLength(60);
		expect(statements.some((signal) => signal.date === '2020-03-23' && signal.score === 1)).toBe(true);
		const trend = buildFedTrend(seed.signals.map(({ date, participantId, score, venue, id }) => ({
			date,
			participantId: participantId as FedParticipantId,
			score,
			venue: venue as FedVenue,
			id,
		})));
		expect(trend!.series.find((point) => point.date === '2020-03-23')!.index).toBeLessThan(3);
		expect(trend!.series.find((point) => point.date === '2020-03-20')!.index).toBeGreaterThan(3);
		expect(trend!.series.find((point) => point.date === '2022-06-15')!.index).toBeGreaterThan(85);
		expect(trend!.series.find((point) => point.date === '2022-08-26')!.index).toBeGreaterThan(85);
	});

	it('does not ship mojibake in titles or replacement characters in quotes', () => {
		for (const signal of seed.signals) {
			expect(signal.title).not.toMatch(/â\x80|â€™|Ã|Â/u);
			for (const quote of signal.quotes) {
				expect(quote.en).not.toMatch(/\ufffd|â\x80/u);
				expect(quote.zh).not.toMatch(/\ufffd|â\x80/u);
				expect(quote.fr).not.toMatch(/\ufffd|â\x80/u);
			}
		}
	});
});

describe('Fed sentiment API', () => {
	it('seeds D1 from the checked-in build and serves localized readings', async () => {
		const { db, sqlite } = fedDatabase();
		const first = await app.request('/api/fed-sentiment?locale=en', {}, { DB: db } as unknown as Env);
		expect(first.status).toBe(200);
		expect(first.headers.get('cache-control')).toBe('public, max-age=300, stale-while-revalidate=600');
		const english = await first.json<any>();
		expect(english.schema).toBe('kertin.fed-sentiment/v4');
		expect(english.weighting).toMatchObject({
			scheme: 'chair-dominant-role-voting',
			chair: 200,
			otherVoter: 1,
			nonVoter: 0.5,
		});
		expect(english.scale).toEqual({ min: 0, max: 100, neutral: 50 });
		expect(english.asOf).toBe('2026-12-18');
		expect(english.index).toBe(73.56);
		expect(english.dispersion).toBe(2.74);
		expect(english.flow).toBe(75.8);
		expect(english.changeSinceLastMeeting).toBe(-0.08);
		expect(english.lastMeeting).toBe('2026-12-09');
		expect(english.nextMeeting).toBe('2027-01-27');
		expect(english.series).toHaveLength(2542);
		expect(english.series[0]).toEqual({ date: '2020-01-03', index: 40 });
		expect(english.series.at(-1)).toEqual({ date: '2026-12-18', index: 73.56 });
		expect(english.series.some((point: any) => point.index === 73.64 && point.date === '2026-12-09')).toBe(true);
		expect(english.fetchedAt).toBe(english.generatedAt);
		expect(typeof english.stale).toBe('boolean');
		expect(english.signalCount).toBe(847);
		expect(english.participantCount).toBe(19);
		expect(english.officialCount).toBe(837);
		expect(english.mediaCount).toBe(10);
		expect(english.fullTextCount).toBe(802);
		expect(english.reportCount).toBe(45);
		expect(english.reviewed).toBe(1519);
		expect(english.excluded).toBe(672);
		expect(english.coverageStart).toBe('2020-01-03');
		expect(english.coverageEnd).toBe('2026-12-18');
		expect(english.signals).toHaveLength(847);
		expect(english.signals.at(-1).id).toBe('williams-cnbc-2026-12-18');
		expect(english.signals[0].quotes[0].translation).toBeNull();
		expect(english.signals.every((signal: any) => signal.analysis.summary && signal.analysis.depth)).toBe(true);
		expect(new Set(english.signals.map((signal: any) => signal.participantId)).size).toBe(32);

		const second = await app.request('/api/fed-sentiment?locale=zh', {}, { DB: db } as unknown as Env);
		expect(second.status).toBe(200);
		const chinese = await second.json<any>();
		expect(chinese.signals[0].title).not.toBe(english.signals[0].title);
		expect(chinese.signals[0].analysis.summary).not.toBe(english.signals[0].analysis.summary);
		expect(chinese.signals[0].quotes[0].translation).toBeTruthy();
		expect(chinese.signals[0].originalTitle).toBe(english.signals[0].title);
		const count = sqlite.prepare('SELECT COUNT(*) AS count FROM fed_sentiment_signals').get() as { count: number };
		expect(count.count).toBe(847);
	});

	it('serves French, defaults to English without a locale, and rejects unknown locales', async () => {
		const { db } = fedDatabase();
		const french = await app.request('/api/fed-sentiment?locale=fr', {}, { DB: db } as unknown as Env);
		expect(french.status).toBe(200);
		const payload = await french.json<any>();
		expect(payload.signals[0].analysis.depth.length).toBeGreaterThan(60);
		expect(payload.signals[0].quotes[0].translation).toBeTruthy();
		const fallback = await app.request('/api/fed-sentiment', {}, { DB: db } as unknown as Env);
		expect((await fallback.json<any>()).signals[0].quotes[0].translation).toBeNull();
		const invalid = await app.request('/api/fed-sentiment?locale=de', {}, { DB: db } as unknown as Env);
		expect(invalid.status).toBe(400);
		await expect(invalid.json()).resolves.toEqual({ error: 'Choose en, zh or fr.' });
	});

	it('serves the compact Aside-shaped series endpoint with no extra payload', async () => {
		const { db } = fedDatabase();
		const response = await app.request('/api/fed-sentiment/trend', {}, { DB: db } as unknown as Env);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('public, max-age=300, stale-while-revalidate=600');
		const trend = await response.json<any>();
		expect(Object.keys(trend).sort()).toEqual([
			'asOf', 'changeSinceLastMeeting', 'dispersion', 'fetchedAt', 'flow', 'index',
			'lastMeeting', 'nextMeeting', 'series', 'stale',
		]);
		expect(trend.index).toBe(73.56);
		expect(trend.series).toHaveLength(2542);
		expect(trend.series[0]).toEqual({ date: '2020-01-03', index: 40 });
		expect(trend.series.at(-1)).toEqual({ date: '2026-12-18', index: 73.56 });
		const full = await (await app.request('/api/fed-sentiment?locale=en', {}, { DB: db } as unknown as Env)).json<any>();
		expect(trend.index).toBe(full.index);
		expect(trend.series).toEqual(full.series);
	});

	it('returns 503 without browser caching when D1 is unavailable', async () => {
		const broken = {
			prepare() { throw new Error('D1 unavailable'); },
		} as unknown as D1Database;
		const response = await app.request('/api/fed-sentiment?locale=en', {}, { DB: broken } as unknown as Env);
		expect(response.status).toBe(503);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(response.headers.get('retry-after')).toBe('120');
		const trend = await app.request('/api/fed-sentiment/trend', {}, { DB: broken } as unknown as Env);
		expect(trend.status).toBe(503);
		expect(trend.headers.get('cache-control')).toBe('no-store');
	});
});
