import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AboutPage from '../src/client/pages/AboutPage';
import EssayPage from '../src/client/pages/EssayPage';
import HomePage from '../src/client/pages/HomePage';

describe('Long View pages', () => {
	it('renders the Chinese home page with the series and every letter', () => {
		const html = renderToStaticMarkup(<HomePage locale="zh" />);
		expect(html).toContain('把判断，');
		expect(html).toContain('写在结果之前。');
		expect(html).toContain('2022 · 熊市来信');
		expect(html).toContain('山雨欲来风满楼');
		expect(html).toContain('Fed Put 与“金委会看跌期权”保护');
		expect(html).toContain('关键词是 WTI');
		expect(html).toContain('也许，这只是熊市反弹的顶部');
		expect(html).toContain('/essays/before-the-storm');
	});

	it('renders the English home page with matching links', () => {
		const html = renderToStaticMarkup(<HomePage locale="en" />);
		expect(html).toContain('Write the call,');
		expect(html).toContain('The 2022 Bear Market Letters');
		expect(html).toContain('The Keyword Is WTI');
		expect(html).toContain('href="/en/essays/before-the-storm"');
	});

	it('renders an article with its chart, rail and next letter', () => {
		const html = renderToStaticMarkup(<EssayPage locale="zh" slug="before-the-storm" />);
		expect(html).toContain('第 01 封');
		expect(html).toContain('class="article-figure"');
		expect(html).toContain('/charts/vgt-2022-01-25.png');
		expect(html).toContain('Vanguard Information Technology Index Fund ETF · 2005–2022');
		expect(html).toContain('aria-current="page"');
		expect(html).toContain('下一封');
		expect(html).toContain('/essays/fed-put-and-the-fsdc-put');
	});

	it('renders the about page with three principles', () => {
		const html = renderToStaticMarkup(<AboutPage locale="en" />);
		expect(html).toContain('Writing is how I refuse to quietly revise the record.');
		expect(html).toContain('Write before the outcome');
		expect(html).toContain('Liquidity leads narrative');
		expect(html).toContain('Let the record show error');
	});
});
