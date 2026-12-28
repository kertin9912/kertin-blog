import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { loadEssayBody } from '../src/client/content/bodies';
import { essays, essayNeighbours, findEssay } from '../src/client/content';
import { LOCALES } from '../src/client/lib/locale';
import HomePage from '../src/client/pages/HomePage';

const slug = 'hormuz-strait-oil-shock-and-2027-surplus';

describe('Hormuz oil shock article', () => {
	it('is a dated post in the exclusive Oil topic with the requested date', () => {
		const essay = findEssay(slug)!;
		expect(essay.date).toBe('2026-12-01');
		expect(essay.order).toBe(29);
		expect(essay.topics).toEqual(['oil']);
		expect(essay.title.zh).toBe('霍尔木兹海峡没有把油价推到 200 美元：供应冲击、库存缓冲与 2027 年的过剩预期');
		expect(essayNeighbours(essay).previous?.slug).toBe('tenfold-maybe-twenty');
		expect(essayNeighbours(essay).next?.slug).toBe('ai-milestones-2026');

		const html = renderToStaticMarkup(<HomePage locale="en" year={2026} tag="oil" allEssays={essays} />);
		expect(html).toContain('<h2 id="year-heading">2026</h2>');
		expect(html).toContain('href="/?year=2026&amp;tag=oil" aria-current="page"');
		expect(html).toContain('1 post');
		expect(html).toContain('The Strait of Hormuz Has Not Pushed Oil to $200');
		expect(html).toContain('<time class="post-date" dateTime="2026-12-01">Dec 1 2026</time>');
		expect(html).toContain('href="/?tag=oil"');
	});

	it('loads the full four-language body with the attribution and source data intact', async () => {
		const attribution = { en: 'Written by ChatGPT', zh: 'Written by ChatGPT', fr: 'Rédigé par ChatGPT', ja: 'ChatGPT 執筆' };
		for (const locale of LOCALES) {
			const content = await loadEssayBody(slug, locale);
			expect(content.match(/^## /gm), locale).toHaveLength(7);
			expect(content.match(/^### /gm), locale).toHaveLength(7);
			expect(content.match(/^\| ---/gm), locale).toHaveLength(6);
			expect(content, locale).toContain(attribution[locale]);
			expect(content, locale).toContain('https://www.iea.org/reports/oil-market-report-december-2026');
			expect(content, locale).toContain('https://www.eia.gov/outlooks/steo/report/global_oil.php');
			expect(content, locale).not.toContain('IEA+1');
			expect(content, locale).not.toContain('utm_source=chatgpt.com');
			if (locale === 'en' || locale === 'fr') {
				expect(content, locale).not.toMatch(/[\u4e00-\u9fff]/u);
				expect(content).toContain(locale === 'en' ? '170 million barrels' : '170 millions de barils');
			}
			if (locale === 'ja') expect(content).toContain('1億7,000万バレル');
		}
	});
});
