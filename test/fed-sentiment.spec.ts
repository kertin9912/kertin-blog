import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import app from '../src/server/index';
import seed from '../src/server/fedSentimentSeed.json';
import {
	FED_PARTICIPANTS,
	addFedDays,
	computeFedIndex,
	fedIndexChange,
	fedScoreBand,
	filterFedRange,
} from '../src/shared/fedSentiment';

function fedDatabase() {
	const sqlite = new DatabaseSync(':memory:');
	sqlite.exec(readFileSync(new URL('../migrations/0004_fed_sentiment.sql', import.meta.url), 'utf8'));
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

describe('Fed sentiment index math', () => {
	it('builds an equal-weight index from each participant’s latest reading', () => {
		const index = computeFedIndex([
			{ participantId: 'warsh', date: '2026-01-01', score: 40 },
			{ participantId: 'williams', date: '2026-01-02', score: 60 },
			{ participantId: 'warsh', date: '2026-01-03', score: 80 },
		]);
		expect(index?.value).toBe(70);
		expect(index?.participants).toBe(2);
		expect(index?.series).toEqual([
			{ date: '2026-01-01', value: 40, participants: 1 },
			{ date: '2026-01-02', value: 50, participants: 2 },
			{ date: '2026-01-03', value: 70, participants: 2 },
		]);
		expect(computeFedIndex([])).toBeNull();
	});

	it('compares with the latest index point on or before the cutoff', () => {
		const series = [
			{ date: '2026-01-01', value: 60, participants: 19 },
			{ date: '2026-01-31', value: 66, participants: 19 },
		];
		expect(fedIndexChange(series, 30)).toBe(6);
		expect(fedIndexChange(series, 31)).toBeNull();
		expect(fedIndexChange([series[0]!], 30)).toBeNull();
		expect(addFedDays('2026-03-01', -1)).toBe('2026-02-28');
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
	});
});

describe('Fed sentiment seed', () => {
	it('keeps all 19 participants, every evidence format, and no report above medium confidence', () => {
		expect(seed.signals).toHaveLength(38);
		expect(new Set(seed.signals.map((signal) => signal.participantId)).size).toBe(19);
		expect(seed.reviewed).toBe(40);
		expect(seed.excluded).toBe(2);
		expect(seed.signals.filter((signal) => signal.sourceKind === 'official')).toHaveLength(28);
		expect(seed.signals.filter((signal) => signal.sourceKind === 'media')).toHaveLength(10);
		expect(seed.signals.filter((signal) => signal.evidence === 'full-text')).toHaveLength(30);
		expect(seed.signals.filter((signal) => signal.evidence === 'report')).toHaveLength(8);
		expect(new Set(seed.signals.map((signal) => signal.venue))).toEqual(new Set(['speech', 'press-conference', 'television', 'podcast', 'panel', 'message', 'written-post']));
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
		expect(seed.signals[0]!.date).toBe('2026-04-29');
		expect(seed.signals.at(-1)!.date).toBe('2026-12-18');
	});
});

describe('Fed sentiment API', () => {
	it('seeds D1 from the checked-in build and serves localized readings', async () => {
		const { db, sqlite } = fedDatabase();
		const first = await app.request('/api/fed-sentiment?locale=en', {}, { DB: db } as unknown as Env);
		expect(first.status).toBe(200);
		expect(first.headers.get('cache-control')).toBe('public, max-age=300, stale-while-revalidate=600');
		const english = await first.json<any>();
		expect(english.signalCount).toBe(38);
		expect(english.participantCount).toBe(19);
		expect(english.officialCount).toBe(28);
		expect(english.mediaCount).toBe(10);
		expect(english.fullTextCount).toBe(30);
		expect(english.reportCount).toBe(8);
		expect(english.reviewed).toBe(40);
		expect(english.excluded).toBe(2);
		expect(english.coverageStart).toBe('2026-04-29');
		expect(english.coverageEnd).toBe('2026-12-18');
		expect(english.signals).toHaveLength(38);
		expect(english.signals.at(-1).id).toBe('williams-cnbc-2026-12-18');
		expect(english.signals[0].quotes[0].translation).toBeNull();
		expect(english.signals.every((signal: any) => signal.analysis.summary && signal.analysis.depth)).toBe(true);
		expect(new Set(english.signals.map((signal: any) => signal.participantId)).size).toBe(19);

		const second = await app.request('/api/fed-sentiment?locale=zh', {}, { DB: db } as unknown as Env);
		expect(second.status).toBe(200);
		const chinese = await second.json<any>();
		expect(chinese.signals[0].title).not.toBe(english.signals[0].title);
		expect(chinese.signals[0].analysis.summary).not.toBe(english.signals[0].analysis.summary);
		expect(chinese.signals[0].quotes[0].translation).toBeTruthy();
		expect(chinese.signals[0].originalTitle).toBe(english.signals[0].title);
		const count = sqlite.prepare('SELECT COUNT(*) AS count FROM fed_sentiment_signals').get() as { count: number };
		expect(count.count).toBe(38);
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

	it('returns 503 without browser caching when D1 is unavailable', async () => {
		const broken = {
			prepare() { throw new Error('D1 unavailable'); },
		} as unknown as D1Database;
		const response = await app.request('/api/fed-sentiment?locale=en', {}, { DB: broken } as unknown as Env);
		expect(response.status).toBe(503);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(response.headers.get('retry-after')).toBe('120');
	});
});
