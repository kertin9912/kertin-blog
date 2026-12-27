import { describe, expect, it } from 'vitest';
import { ESSAY_TOPICS, essayNeighbours, essays, findEssay, mergeEssayLists, type Essay } from '../src/client/content';
import { LOCALES } from '../src/client/lib/locale';

describe("Kertin's blog content", () => {
	it('publishes all eighteen posts in chronological order', () => {
		expect(essays.map((essay) => essay.slug)).toEqual([
			'before-the-storm', 'fed-put-and-the-fsdc-put', 'the-keyword-is-wti', 'maybe-the-top-of-a-bmr',
			'when-will-the-us-enter-a-recession',
			'2023-market-review', 'this-is-not-2000', 'us-etf-issuers', '2024-market-review', '2022-bear-market-review', 'after-the-capitulation',
			'two-investment-principles', 'the-great-ai-stock-massacre', 'either-everyone-is-wrong', 'the-ai-bear-case', 'tenfold-maybe-twenty',
			'ai-milestones-2026', 'nasdaq-2026-recap',
		]);
		expect(essays.map((essay) => essay.date)).toEqual([
			'2022-01-25', '2022-03-17', '2022-06-01', '2022-08-12',
			'2023-11-26',
			'2023-12-31', '2024-08-15', '2024-08-20', '2024-12-31', '2025-02-23', '2025-04-06',
			'2026-01-08', '2026-11-07', '2026-11-11', '2026-11-21', '2026-11-22',
			'2026-12-27', '2026-12-31',
		]);
	});

	it('has complete, non-empty copy in all four languages', () => {
		for (const essay of essays) {
			expect(Object.keys(essay.title).sort()).toEqual([...LOCALES].sort());
			expect(Object.keys(essay.content).sort()).toEqual([...LOCALES].sort());
			for (const locale of LOCALES) {
				expect(essay.title[locale].trim().length).toBeGreaterThan(0);
				expect(essay.summary[locale].trim().length).toBeGreaterThan(20);
				expect(essay.tags[locale].length).toBeGreaterThan(1);
				expect(essay.content[locale].trim().length).toBeGreaterThan(100);
				expect(essay.readingMinutes[locale]).toBeGreaterThan(0);
			}
		}
	});

	it('keeps the source figures and follow-up links with the letters', () => {
		const first = findEssay('before-the-storm');
		expect(first?.content.zh).toContain('/charts/vgt-2022-01-25.png');
		expect(first?.content.zh).toContain('/charts/csi-liquor-2022-01-25.png');
		expect(first?.content.en).toContain('/charts/csi-healthcare-2022-01-25.png');
		expect(findEssay('maybe-the-top-of-a-bmr')?.content.zh).toContain('/charts/fed-probabilities-2022-08-12.png');
	});

	it('keeps the new ETF research as structured tables', () => {
		const etf = findEssay('us-etf-issuers');
		expect(etf?.content.en).toContain('| IVV | S&P 500 | 0.03% | $508.9bn |');
		expect(etf?.content.zh).toContain('## Vanguard');
		expect(etf?.content.en).toContain('## State Street · SPDR');
	});

	it('files every post under exactly one archive topic', () => {
		const counts = Object.fromEntries(ESSAY_TOPICS.map((topic) => [topic, essays.filter((essay) => essay.topics.includes(topic)).length]));
		expect(counts).toEqual({ investment: 17, ai: 1 });
		expect(essays.every((essay) => essay.topics.length === 1)).toBe(true);
	});

	it('resolves previous and next letters at the edges', () => {
		const first = essays[0]!;
		expect(essayNeighbours(first).previous).toBeNull();
		expect(essayNeighbours(first).next?.slug).toBe('fed-put-and-the-fsdc-put');
		const last = essays[essays.length - 1]!;
		expect(essayNeighbours(last).next).toBeNull();
		expect(findEssay('missing')).toBeUndefined();
	});

	it('keeps the new 2023-11-26 revision in sequence and marks its verdict as wrong', () => {
		const essay = findEssay('when-will-the-us-enter-a-recession');
		expect(essay?.date).toBe('2023-11-26');
		expect(essay?.order).toBe(5);
		expect(essay?.verdict).toBe('wrong');
		expect(essayNeighbours(essay!).previous?.slug).toBe('maybe-the-top-of-a-bmr');
		expect(essayNeighbours(essay!).next?.slug).toBe('2023-market-review');
		expect(essays.filter((entry) => entry.verdict).map((entry) => entry.slug)).toEqual(['when-will-the-us-enter-a-recession']);
		for (const locale of LOCALES) {
			expect(essay?.content[locale]).toContain('/charts/us-yield-curve-2023-11-26.png');
			expect(essay?.content[locale]).toContain('/charts/fed-reverse-repo-2023-11-26.png');
			expect(essay?.content[locale]).toContain('/charts/excess-savings-2023-11-26.png');
		}
	});

	it('merges synced posts without dupes and places them between static neighbours', () => {
		const remote: Essay = {
			...essays[0],
			slug: 'synced-remote-test',
			date: '2027-01-02',
			order: 2_000_000_000,
			title: { ...essays[0].title, en: 'Synced from Aside' },
			gallery: [{ url: '/media/ramblings/test/pixel.png', alt: { ...essays[0].title } }],
		};
		const merged = mergeEssayLists([remote, essays[0], remote]);
		expect(merged).toHaveLength(19);
		expect(findEssay('synced-remote-test', merged)).toBe(remote);
		expect(findEssay('synced-remote-test')).toBeUndefined();
		expect(merged.some((essay) => essay.slug === 'before-the-storm')).toBe(true);
		const neighbours = essayNeighbours(remote, merged);
		expect(neighbours.previous?.slug).toBe('nasdaq-2026-recap');
		expect(neighbours.next).toBeNull();
	});
});
