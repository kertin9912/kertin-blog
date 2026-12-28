import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MathMarkdown from '../src/client/components/MathMarkdown';
import { loadEssayBody } from '../src/client/content/bodies';
import { essays, findEssay, essayNeighbours } from '../src/client/content';
import HomePage from '../src/client/pages/HomePage';
import { LOCALES } from '../src/client/lib/locale';
import { parseRoute, routePath } from '../src/client/lib/routes';

describe('equity valuation article', () => {
	it('is a regular dated investment post with the requested 2023 date', () => {
		const essay = findEssay('equity-valuation')!;
		expect(essay.date).toBe('2023-06-01');
		expect(essay.order).toBe(8);
		expect(essay.topics).toEqual(['valuation']);
		expect(essayNeighbours(essay).previous?.slug).toBe('market-is-still-in-lalaland');
		expect(essayNeighbours(essay).next?.slug).toBe('when-will-the-us-enter-a-recession');
		expect(routePath('en', 'essay', 'equity-valuation')).toBe('/essays/equity-valuation');
		expect(parseRoute('/guides/equity-valuation')).toEqual({ locale: 'en', page: 'not-found' });

		const html = renderToStaticMarkup(<HomePage locale="en" year={2023} allEssays={essays} />);
		expect(html).toContain('4 posts');
		expect(html).toContain('Jun 1 2023');
		expect(html).toContain('Stock Valuation: How Do You Determine');
		expect(html).toContain('Understanding Equity Valuation');
	});

	it('loads the full four-language body on demand with formulas and tables', async () => {
		for (const locale of LOCALES) {
			const content = await loadEssayBody('equity-valuation', locale);
			expect(content.match(/^## /gm), locale).toHaveLength(8);
			expect(content.match(/^### /gm), locale).toHaveLength(17);
			expect(content.match(/^\| ---/gm), locale).toHaveLength(4);
			expect(content.split('\n').filter((line) => line === '$$'), locale).toHaveLength(50);
			if (locale === 'en' || locale === 'fr') {
				expect(content, locale).not.toMatch(/[\u4e00-\u9fff]/u);
				expect(content).toContain('171.67');
			}
		}
	});

	it('renders display formulas with KaTeX without turning dollar amounts into math', () => {
		const html = renderToStaticMarkup(
			<MathMarkdown locale="en">{'Formula:\n\n$$\nPV=\\frac{FV}{(1+r)^n}\n$$'}</MathMarkdown>,
		);
		expect(html).toContain('katex-display');
		const money = renderToStaticMarkup(<MathMarkdown locale="en">It costs $100 and $200 today.</MathMarkdown>);
		expect(money).toContain('It costs $100 and $200 today.');
		expect(money).not.toContain('katex');
	});
});
