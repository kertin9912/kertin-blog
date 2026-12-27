import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ArticleMarkdown from '../src/client/components/ArticleMarkdown';
import { findEssay } from '../src/client/content';

describe('stock ticker recognition', () => {
	it('turns dollar-prefixed stock symbols into blue stock-symbol spans', () => {
		const html = renderToStaticMarkup(<ArticleMarkdown locale="en">{'Watch $CRWV, $MU, $SNDK and $BRK.B — but not $100 or $lower.'}</ArticleMarkdown>);
		expect(html).toContain('<span class="stock-symbol">$CRWV</span>');
		expect(html).toContain('<span class="stock-symbol">$MU</span>');
		expect(html).toContain('<span class="stock-symbol">$SNDK</span>');
		expect(html).toContain('<span class="stock-symbol">$BRK.B</span>');
		expect(html).not.toContain('<span class="stock-symbol">$100</span>');
		expect(html).not.toContain('stock-symbol">$lower');
	});

	it('does not rewrite links or inline code', () => {
		const html = renderToStaticMarkup(<ArticleMarkdown locale="en">{'[$NVDA](https://example.com) and `$TSLA`.'}</ArticleMarkdown>);
		expect(html).toMatch(/<a[^>]+href="https:\/\/example.com"[^>]*>\$NVDA<\/a>/);
		expect(html).toContain('<code>$TSLA</code>');
		expect(html).not.toContain('stock-symbol');
	});

	it('highlights symbols across the rendered AI bear case', () => {
		const essay = findEssay('the-ai-bear-case')!;
		const html = renderToStaticMarkup(<ArticleMarkdown locale="en">{essay.content.en}</ArticleMarkdown>);
		for (const ticker of ['$CRWV', '$MU', '$SNDK', '$NVDA', '$GOOG', '$MSFT']) {
			expect(html).toContain(`<span class="stock-symbol">${ticker}</span>`);
		}
	});
});
