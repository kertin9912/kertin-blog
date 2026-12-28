import { describe, expect, it } from 'vitest';
import { essays } from '../src/client/content';
import { loadEssayBody } from '../src/client/content/bodies';
import { LOCALES } from '../src/client/lib/locale';
import { buildSearchIndex, filterSearchIndex, loadSearchIndex, normalizeSearchText } from '../src/client/lib/search';

describe('archive search', () => {
	it('folds case, accents and punctuation for matching', () => {
		expect(normalizeSearchText('  Élections, AI-CAPEX! ')).toBe('elections ai capex');
	});

	it('matches all terms across titles, summaries, tags, dates and bodies', () => {
		const index = buildSearchIndex(essays, 'en');
		expect(filterSearchIndex(index, 'OpenClaw').map((essay) => essay.slug)).toEqual(['ai-milestones-2026']);
		expect(filterSearchIndex(index, 'peter steinberger')).toHaveLength(1);
		expect(filterSearchIndex(index, 'OpenClaw nvidia')).toHaveLength(0);
		expect(filterSearchIndex(index, 'Federal Reserve').some((essay) => essay.slug === 'before-the-storm')).toBe(true);
		expect(filterSearchIndex(index, '2026-12-27').some((essay) => essay.slug === 'ai-milestones-2026')).toBe(true);
	});

	it('applies the query only to the supplied year/tag selection', () => {
		const y2026 = buildSearchIndex(essays.filter((essay) => essay.date.startsWith('2026')), 'en');
		const aiOnly = buildSearchIndex(essays.filter((essay) => essay.topics.includes('ai')), 'en');
		const investmentOnly = buildSearchIndex(essays.filter((essay) => essay.topics.includes('investment')), 'en');
		expect(filterSearchIndex(y2026, 'OpenClaw')).toHaveLength(1);
		expect(filterSearchIndex(aiOnly, 'OpenClaw')).toHaveLength(1);
		expect(filterSearchIndex(investmentOnly, 'OpenClaw')).toHaveLength(0);
		expect(filterSearchIndex(buildSearchIndex(essays.filter((essay) => essay.date.startsWith('2024')), 'en'), 'OpenClaw')).toHaveLength(0);
	});

	it('loads locale-specific full-text indexes and the lazy article body', async () => {
		for (const locale of LOCALES) {
			const index = await loadSearchIndex(locale);
			expect(Object.keys(index), locale).toHaveLength(30);
			expect(index['ai-milestones-2026'], locale).toContain('openclaw');
		}
		const en = await loadSearchIndex('en');
		expect(filterSearchIndex(buildSearchIndex(essays, 'en', en), 'OpenClaw')[0]?.slug).toBe('ai-milestones-2026');

		const body = await loadEssayBody('ai-milestones-2026', 'en');
		expect(body).toContain('January 30 | Peter Steinberger');
		expect(body).toContain('## Timeline');
	});
});
