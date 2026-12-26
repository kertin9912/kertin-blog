import { describe, expect, it } from 'vitest';
import { essayNeighbours, essays, findEssay, series } from '../src/client/content';

describe('Long View content', () => {
	it('publishes the four 2022 letters in chronological order', () => {
		expect(essays.map((essay) => essay.slug)).toEqual(['before-the-storm', 'fed-put-and-the-fsdc-put', 'the-keyword-is-wti', 'maybe-the-top-of-a-bmr']);
		expect(essays.map((essay) => essay.date)).toEqual(['2022-01-25', '2022-03-17', '2022-06-01', '2022-08-12']);
		expect(series.title.zh).toBe('2022 · 熊市来信');
		expect(series.number).toBe('01');
	});

	it('has complete, non-empty copy in both languages', () => {
		for (const essay of essays) {
			for (const locale of ['zh', 'en'] as const) {
				expect(essay.title[locale].trim().length).toBeGreaterThan(0);
				expect(essay.summary[locale].trim().length).toBeGreaterThan(20);
				expect(essay.tags[locale].length).toBeGreaterThan(1);
				expect(essay.content[locale].trim().length).toBeGreaterThan(700);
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

	it('resolves previous and next letters at the edges', () => {
		const first = essays[0]!;
		expect(essayNeighbours(first).previous).toBeNull();
		expect(essayNeighbours(first).next?.slug).toBe('fed-put-and-the-fsdc-put');
		const last = essays[essays.length - 1]!;
		expect(essayNeighbours(last).next).toBeNull();
		expect(findEssay('missing')).toBeUndefined();
	});
});
