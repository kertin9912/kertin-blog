import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import GuideMarkdown from '../src/client/components/GuideMarkdown';
import SiteHeader from '../src/client/components/SiteHeader';
import GuidePage from '../src/client/pages/GuidePage';
import GuidesPage from '../src/client/pages/GuidesPage';

describe('Guides pages', () => {
	it('lists the undated equity valuation guide with the Guides nav active', () => {
		const html = renderToStaticMarkup(<GuidesPage locale="en" />);
		expect(html).toContain('<h1 id="guides-title" class="guides-title">Guides</h1>');
		expect(html).toContain('Stock Valuation: How Do You Determine What a Company&#x27;s Shares Are Really Worth?');
		expect(html).toContain('Understanding Equity Valuation');
		expect(html).toContain('href="/guides/equity-valuation"');
		expect(html).not.toContain('<time');
		const header = renderToStaticMarkup(<SiteHeader locale="en" route={{ locale: 'en', page: 'guides' }} />);
		expect(header).toContain('href="/guides"');
		expect(header).toMatch(/class="site-nav-link"[^>]*aria-current="page">Guides<\/a>/);
	});

	it('renders the guide detail without a publication date and with the shared record', () => {
		const html = renderToStaticMarkup(<GuidePage locale="zh" slug="equity-valuation" />);
		expect(html).toContain('股价估值：如何判断一家公司的股票究竟值多少钱？');
		expect(html).toContain('Understanding Equity Valuation');
		expect(html).toContain('href="/zh/guides"');
		expect(html).toContain('class="guide-eyebrow">指南</p>');
		expect(html).not.toContain('<time');
		expect(html).toContain('本文由 AI 共同撰写。');
	});

	it('renders display formulas through KaTeX in guide markdown', () => {
		const html = renderToStaticMarkup(
			<GuideMarkdown locale="en">{'Formula:\n\n$$\nPV=\\frac{FV}{(1+r)^n}\n$$'}</GuideMarkdown>,
		);
		expect(html).toContain('katex-display');
		expect(html).toContain('katex');
		const money = renderToStaticMarkup(<GuideMarkdown locale="en">It costs $100 and $200 today.</GuideMarkdown>);
		expect(money).toContain('It costs $100 and $200 today.');
		expect(money).not.toContain('katex');
	});
});
