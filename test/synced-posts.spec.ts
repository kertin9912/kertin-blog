import { describe, expect, it } from 'vitest';
import { blogDate, listSyncedPosts, parseSyncPost, slugify, SyncedPostError } from '../src/server/syncedPosts';

const base = {
	sourcePostId: '22222222-2222-4222-8222-222222222222',
	sourceOccurredAt: '2026-12-27T16:30:00.000Z',
	sourceUpdatedAt: '2026-12-27T16:30:00.000Z',
	topic: 'investment',
	localized: {
		title: { en: 'A slower market', zh: '慢下来的市场', fr: 'Un marché plus calme' },
		summary: { en: 'A short summary.', zh: '一段简短摘要。', fr: 'Un court résumé.' },
		tags: { en: ['Markets'], zh: ['市场'], fr: ['Marchés'] },
		content: { en: 'Body text.', zh: '正文。', fr: 'Texte du corps.' },
	},
	images: [{
		fileName: 'chart.png',
		contentType: 'image/png',
		dataBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2n0sAAAAASUVORK5CYII=',
	}],
};

describe('synced rambling payloads', () => {
	it('normalizes a complete three-language payload', () => {
		const parsed = parseSyncPost(base);
		expect(parsed.sourcePostId).toBe(base.sourcePostId);
		expect(parsed.topic).toBe('investment');
		expect(parsed.localized.tags.fr).toEqual(['Marchés']);
		expect(parsed.images).toHaveLength(1);
	});

	it('ignores legacy Japanese fields from older sync clients', () => {
		const parsed = parseSyncPost({
			...base,
			localized: {
				...base.localized,
				title: { ...base.localized.title, ja: 'Legacy title' },
				content: { ...base.localized.content, ja: 'Legacy body' },
			},
		});
		expect(parsed.localized.title).toEqual(base.localized.title);
		expect('ja' in parsed.localized.content).toBe(false);
	});

	it('keeps the body exactly as provided, including surrounding whitespace', () => {
		const exact = '  ## Heading\r\n\r\nBody with trailing whitespace.  \r\n';
		const parsed = parseSyncPost({
			...base,
			localized: { ...base.localized, content: { en: exact, zh: exact, fr: exact } },
		});
		expect(parsed.localized.content.en).toBe(exact);
	});

	it('rejects incomplete or invalid sync payloads before storage', () => {
		const expectStatus = (payload: unknown, status: number) => {
			try {
				parseSyncPost(payload);
				throw new Error('expected parseSyncPost to throw');
			} catch (error) {
				expect(error).toBeInstanceOf(SyncedPostError);
				expect((error as SyncedPostError).status).toBe(status);
			}
		};
		expectStatus({ ...base, topic: 'other' }, 400);
		expectStatus({ ...base, sourcePostId: '../escape' }, 400);
		expectStatus({ ...base, sourceOccurredAt: 'not-a-date' }, 400);
		expectStatus({ ...base, localized: { ...base.localized, title: { en: 'Only English' } } }, 400);
		expectStatus({ ...base, localized: { ...base.localized, tags: { ...base.localized.tags, en: [] } } }, 400);
		expectStatus({ ...base, images: Array.from({ length: 21 }, () => base.images[0]) }, 413);
	});

	it('converts the occurred-at instant to a Shanghai calendar date and makes readable slugs', () => {
		expect(blogDate('2026-12-27T16:30:00.000Z')).toBe('2026-12-28');
		expect(blogDate('2026-12-27T15:59:59.999Z')).toBe('2026-12-27');
		expect(slugify('Quand les États-Unis entreront-ils en récession ?')).toBe('quand-les-etats-unis-entreront-ils-en-recession');
		expect(slugify('美国何时陷入衰退？')).toBe('');
	});

	it('turns stored rows into complete article DTOs with gallery and reading time', async () => {
		const payload = {
			title: { ...base.localized.title, ja: 'Legacy title' },
			summary: base.localized.summary,
			tags: base.localized.tags,
			content: base.localized.content,
			images: [{
				key: 'ramblings/22222222/pixel.png',
				fileName: 'chart.png',
				contentType: 'image/png',
				byteSize: 68,
				alt: { en: 'Chart', zh: '图表', fr: 'Graphique', ja: 'Legacy chart' },
			}],
		};
		const row = {
			source_post_id: base.sourcePostId,
			slug: 'a-slower-market',
			date: '2026-12-28',
			topic: 'investment',
			payload: JSON.stringify(payload),
			source_occurred_at: base.sourceOccurredAt,
			source_updated_at: base.sourceUpdatedAt,
			published_at: '2026-12-28T01:00:00.000Z',
			updated_at: '2026-12-28T01:00:00.000Z',
		};
		const db = { prepare: () => ({ all: async () => ({ results: [row] }) }) } as unknown as D1Database;
		const [post] = await listSyncedPosts(db);
		expect(post.slug).toBe('a-slower-market');
		expect(post.topics).toEqual(['investment']);
		expect('ja' in post.title).toBe(false);
		expect(post.readingMinutes.en).toBe(1);
		expect(post.gallery[0].url).toBe('/media/ramblings/22222222/pixel.png');
		expect('ja' in post.gallery[0].alt).toBe(false);
		expect(post.gallery[0].alt.fr).toBe('Graphique');
	});
});
