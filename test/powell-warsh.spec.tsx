import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { loadEssayBody } from '../src/client/content/bodies';
import { essays, essayNeighbours, findEssay } from '../src/client/content';
import { LOCALES } from '../src/client/lib/locale';
import HomePage from '../src/client/pages/HomePage';

const slug = 'powell-and-warsh-two-fed-chairs';

describe('Powell and Warsh article', () => {
	it('is a regular 2026-11-01 investment post in chronological order', () => {
		const essay = findEssay(slug)!;
		expect(essay.date).toBe('2026-11-01');
		expect(essay.order).toBe(24);
		expect(essay.topics).toEqual(['investment']);
		expect(essay.title.zh).toBe('Powell 和 Warsh：两任 Fed Chair 的差异');
		expect(essayNeighbours(essay).previous?.slug).toBe('nvda-q2-fy2027-results');
		expect(essayNeighbours(essay).next?.slug).toBe('the-great-ai-stock-massacre');

		const html = renderToStaticMarkup(<HomePage locale="en" year={2026} allEssays={essays} />);
		expect(html).toContain('Powell and Warsh: How the Two Fed Chairs Differ');
		expect(html).toContain('<time class="post-date" dateTime="2026-11-01">Nov 1 2026</time>');
	});

	it('loads the complete English, Chinese and French article with its quotes and table intact', async () => {
		for (const locale of LOCALES) {
			const content = await loadEssayBody(slug, locale);
			expect(content.match(/^## /gm), locale).toHaveLength(4);
			expect(content.match(/^### /gm), locale).toHaveLength(3);
			expect(content.match(/^\| ---/gm), locale).toHaveLength(1);
			expect(content.match(/^> /gm), locale).toHaveLength(6);
			expect(content, locale).toContain('> "The time has come for policy to adjust."');
			expect(content, locale).toContain('80');
			if (locale === 'en' || locale === 'fr') expect(content, locale).not.toMatch(/[\u4e00-\u9fff]/u);
		}
	});
});
