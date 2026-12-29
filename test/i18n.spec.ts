import { describe, expect, it } from 'vitest';
import { copy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';

describe('multilingual interface copy', () => {
	it('has the same structure and language labels in all three languages', () => {
		for (const locale of LOCALES) {
			expect(Object.keys(copy[locale])).toEqual(Object.keys(copy.en));
			expect(Object.keys(copy[locale].archive)).toEqual(Object.keys(copy.en.archive));
			expect(Object.keys(copy[locale].article)).toEqual(Object.keys(copy.en.article));
			expect(Object.keys(copy[locale].article.verdict)).toEqual(['wrong', 'correct']);
			expect(Object.keys(copy[locale].agentFriendly)).toEqual(['title', 'body']);
			expect(Object.keys(copy[locale].navigation).sort()).toEqual(['about', 'blog', 'charts', 'label', 'markets']);
			expect(Object.keys(copy[locale].about)).toEqual(Object.keys(copy.en.about));
			expect(copy[locale].about.typewriterWords[0]).toBe('Kertin');
			expect(copy[locale].about.typewriterWords).toHaveLength(4);
			expect(Object.keys(copy[locale].about.agents)).toEqual(['earnings', 'fed']);
			expect(copy[locale].about.agents.earnings.title).toBe('Earnings Flash Agent');
			expect(copy[locale].about.agents.fed.title).toBe('Fed Pulse Agent');
			expect(copy[locale].about.skills.map((skill) => skill.title)).toEqual(copy.en.about.skills.map((skill) => skill.title));
			if (locale !== 'en') expect(copy[locale].about.typewriterWords).not.toEqual(copy.en.about.typewriterWords);
			expect(Object.keys(copy[locale].archive.tags).sort()).toEqual(['ai', 'fed', 'investment', 'oil', 'trump', 'valuation']);
			expect(Object.keys(copy[locale].markets)).toEqual(['title']);
			expect(Object.keys(copy[locale].market)).toEqual(Object.keys(copy.en.market));
			expect(Object.keys(copy[locale].market.ranges)).toEqual(['1M', '6M', 'YTD', '1Y', '5Y']);
			expect(Object.keys(copy[locale].macro)).toEqual(Object.keys(copy.en.macro));
			expect(Object.keys(copy[locale].macro.inflation)).toEqual(Object.keys(copy.en.macro.inflation));
			expect(Object.keys(copy[locale].macro.inflation.modes)).toEqual(['year', 'month', 'quarter']);
			expect(Object.keys(copy[locale].macro.inflation.measures)).toEqual(['cpi', 'coreCpi', 'pce', 'corePce']);
			expect(Object.keys(copy[locale].macro.gdpnow)).toEqual(Object.keys(copy.en.macro.gdpnow));
			expect(Object.keys(copy[locale].recovery)).toEqual(['title', 'body', 'reload']);
			expect(Object.keys(copy[locale].language).sort()).toEqual(['en', 'fr', 'label', 'zh']);
			expect(copy[locale].disclosure.trim().length).toBeGreaterThan(30);
		}
	});

	it('uses the agreed brand name in every language', () => {
		for (const locale of LOCALES) expect(copy[locale].brand).toBe("Kertin's blog");
	});
});
