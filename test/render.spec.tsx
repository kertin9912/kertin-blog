import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import LanguageSwitch from '../src/client/components/LanguageSwitch';
import SiteFooter from '../src/client/components/SiteFooter';
import SiteHeader from '../src/client/components/SiteHeader';
import VerdictNote from '../src/client/components/VerdictNote';
import { essays, type Essay } from '../src/client/content';
import ChartsPage from '../src/client/pages/ChartsPage';
import EssayPage from '../src/client/pages/EssayPage';
import HomePage from '../src/client/pages/HomePage';

describe("Kertin's blog pages", () => {
	it('renders a bare year archive instead of a marketing hero', () => {
		const html = renderToStaticMarkup(<HomePage locale="zh" year={2022} />);
		expect(html).toContain('<h1 class="sr-only">文章</h1>');
		expect(html).not.toContain('archive-header');
		expect(html).not.toContain('28 篇');
		expect(html).toContain('6 篇');
		expect(html).toContain('aria-current="page"');
		expect(html).toContain('山雨欲来风满楼');
		expect(html).toContain('Fed Put 与“金委会看跌期权”保护');
		expect(html).toContain('关键词是 WTI');
		expect(html).toContain('也许，这只是熊市反弹的顶部');
		expect(html).toContain('海啸将至：不要与美联储作对');
		expect(html).toContain('尚未投降：先按兵不动');
		expect(html).toContain('/essays/before-the-storm');
		expect(html).not.toContain('把判断');
		expect(html).not.toContain('投资观点');
	});

	it('renders the English archive and routes to every year', () => {
		const html = renderToStaticMarkup(<HomePage locale="en" year={2022} />);
		expect(html).toContain('<h1 class="sr-only">Writing</h1>');
		expect(html).not.toContain('28 posts');
		expect(html).toContain('The Keyword Is WTI');
		expect(html).toContain('href="/?year=2022"');
		expect(html).toContain('href="/essays/before-the-storm"');
	});

	it('renders the French archive chrome', () => {
		const french = renderToStaticMarkup(<HomePage locale="fr" year={2022} />);
		expect(french).toContain('<h1 class="sr-only">Articles</h1>');
		expect(french).toContain('6 articles');
		expect(french).toContain('Année');
		expect(french).toContain('Thèmes');
		expect(french).toContain('Plus récents d’abord');
		expect(french).toContain('/fr/essays/before-the-storm');
		expect(french).toContain('<time class="post-date" dateTime="2022-01-25">25 janv. 2022</time>');
	});

	it('shows a quiet empty state for a year without posts', () => {
		const html = renderToStaticMarkup(<HomePage locale="en" year={2021} />);
		expect(html).toContain('Nothing here yet.');
		expect(html).toContain('Try another year or tag to keep browsing.');
		expect(html).not.toContain('Before the Storm');
	});

	it('renders the three posts requested for 2024', () => {
		const html = renderToStaticMarkup(<HomePage locale="en" year={2024} />);
		expect(html).toContain('<h2 id="year-heading">2024</h2>');
		expect(html).toContain('3 posts');
		expect(html).toContain('The Giants of US ETF Issuers');
		expect(html).toContain('This Is Not 2000');
	});

	it('renders the 2025 posts', () => {
		const html = renderToStaticMarkup(<HomePage locale="zh" year={2025} />);
		expect(html).toContain('<h2 id="year-heading">2025</h2>');
		expect(html).toContain('2 篇');
		expect(html).toContain('2022 熊市复盘');
		expect(html).toContain('史诗级抛售之后');
	});

	it('renders the newest year with 18 posts and newest-first order', () => {
		const html = renderToStaticMarkup(<HomePage locale="en" year={2026} />);
		expect(html).toContain('<h2 id="year-heading">2026</h2>');
		expect(html).toContain('18 posts');
		expect(html).toContain('Showing 10 of 18');
		expect(html).toContain('November 5, 2026 — The Great AI Stock Massacre');
		expect(html).toContain('The AI Bear Case');
		expect(html).toContain('Tenfold, Maybe Twenty');
		expect(html).toContain('AI Milestones Worth Remembering From 2026');
		expect(html).toContain('Nasdaq 2026 Recap');
		expect(html).toContain('TRUMP 2.0: War, Tariffs, and Geopolitical Coercion');
		expect(html).toContain('NV Is the Nasdaq, and the Nasdaq Is NV');
		expect(html).toContain('Powell and Warsh: How the Two Fed Chairs Differ');
		expect(html).not.toContain('NVDA Q2 Earnings Analysis: Quarterly Revenue Nears $100 Billion');
		expect(html).not.toContain('My Two Baseline Investment Principles');
		expect(html).not.toContain('TSM Q2: Earnings, Guidance, and CAPEX All Revised Upward');
	});

	it('filters by tag across every year and keeps the year filter combinable', () => {
		const ai = renderToStaticMarkup(<HomePage locale="en" year={null} tag="ai" />);
		expect(ai).toContain('<h2 id="year-heading">AI</h2>');
		expect(ai).toContain('1 post');
		expect(ai).toContain('AI Milestones Worth Remembering From 2026');
		expect(ai).not.toContain('Nothing here yet.');
		expect(ai).not.toContain('The AI Bear Case');
		expect(ai).toContain('href="/?tag=investment"');

		const trump = renderToStaticMarkup(<HomePage locale="en" year={null} tag="trump" />);
		expect(trump).toContain('<h2 id="year-heading">Trump</h2>');
		expect(trump).toContain('1 post');
		expect(trump).toContain('TRUMP 2.0: War, Tariffs, and Geopolitical Coercion');
		expect(trump).not.toContain('The AI Bear Case');
		expect(trump).toContain('href="/?tag=trump"');

		const investment = renderToStaticMarkup(<HomePage locale="zh" year={null} tag="investment" />);
		expect(investment).toContain('<h2 id="year-heading">投资</h2>');
		expect(investment).toContain('28 篇');
		expect(investment).toContain('已显示 10 / 28 篇');
		expect(investment).toContain('NVDA Q2财报解析：单季营收逼近千亿美元');
		expect(investment).not.toContain('美国大型 ETF 发行商研究');
		expect(investment).toContain('AI 的看空理由');

		const valuation = renderToStaticMarkup(<HomePage locale="en" year={null} tag="valuation" />);
		expect(valuation).toContain('<h2 id="year-heading">Valuation</h2>');
		expect(valuation).toContain('1 post');
		expect(valuation).toContain('Stock Valuation: How Do You Determine What a Company');
		expect(valuation).toContain('href="/?tag=valuation"');

		const fed = renderToStaticMarkup(<HomePage locale="en" year={null} tag="fed" />);
		expect(fed).toContain('<h2 id="year-heading">Fed</h2>');
		expect(fed).toContain('1 post');
		expect(fed).toContain('Powell and Warsh: How the Two Fed Chairs Differ');
		expect(fed).toContain('href="/?tag=fed"');
		const combined = renderToStaticMarkup(<HomePage locale="en" year={2024} tag="ai" />);
		expect(combined).toContain('Nothing here yet.');
	});

	it('toggles chronological order while preserving the current filters', () => {
		const ascending = renderToStaticMarkup(<HomePage locale="en" year={2026} tag="investment" sort="asc" />);
		expect(ascending).toContain('Sort: Oldest first');
		expect(ascending).toContain('href="/?year=2026&amp;tag=investment"');
		expect(ascending.indexOf('TSM Q2: Earnings, Guidance, and CAPEX All Revised Upward')).toBeLessThan(ascending.indexOf('NVDA Q2 Earnings Analysis: Quarterly Revenue Nears $100 Billion'));

		const descending = renderToStaticMarkup(<HomePage locale="en" year={2026} tag="investment" sort="desc" />);
		expect(descending).toContain('Sort: Newest first');
		expect(descending.indexOf('Nasdaq 2026 Recap')).toBeLessThan(descending.indexOf('NVDA Q2 Earnings Analysis: Quarterly Revenue Nears $100 Billion'));
		expect(descending).toContain('href="/?year=2026&amp;tag=investment&amp;sort=asc"');
		expect(descending).not.toContain('TSM Q2: Earnings, Guidance, and CAPEX All Revised Upward');
	});

	it('shows all three languages in the agreed switch order', () => {
		const html = renderToStaticMarkup(<LanguageSwitch locale="en" route={{ locale: 'en', page: 'home' }} search="?sort=desc" />);
		expect(html.indexOf('>EN</a>')).toBeLessThan(html.indexOf('>中文</a>'));
		expect(html.indexOf('>中文</a>')).toBeLessThan(html.indexOf('>FR</a>'));
		expect(html).toContain('href="/?sort=desc"');
		expect(html).toContain('href="/zh?sort=desc"');
		expect(html).toContain('href="/fr?sort=desc"');
	});

	it('shows one complete date with the year on each card instead of a large day number', () => {
		const allYears = renderToStaticMarkup(<HomePage locale="en" year={null} sort="asc" />);
		expect(allYears).toContain('<time class="post-date" dateTime="2022-01-25">Jan 25 2022</time>');
		expect(allYears).toContain('<time class="post-date" dateTime="2022-09-24">Sep 24 2022</time>');
		expect(allYears).not.toContain('class="post-month"');
		expect(allYears).not.toContain('class="post-day"');
		expect(allYears).not.toContain('class="post-year"');

		const tagged = renderToStaticMarkup(<HomePage locale="en" year={null} tag="ai" />);
		expect(tagged).toContain('<time class="post-date" dateTime="2026-12-27">Dec 27 2026</time>');

		const oneYear = renderToStaticMarkup(<HomePage locale="en" year={2026} />);
		expect(oneYear).toContain('<time class="post-date" dateTime="2026-12-31">Dec 31 2026</time>');
		expect(oneYear).not.toContain('class="post-day"');
	});

	it('renders at most the first ten posts until the reader scrolls to the bottom', () => {
		const allYears = renderToStaticMarkup(<HomePage locale="en" year={null} />);
		expect(allYears.match(/class="post-card"/g)).toHaveLength(10);
		expect(allYears).toContain('Showing 10 of 33');
		expect(allYears).toContain('Nasdaq 2026 Recap');
		expect(allYears).toContain('TRUMP 2.0: War, Tariffs, and Geopolitical Coercion');
		expect(allYears).toContain('NV Is the Nasdaq, and the Nasdaq Is NV');
		expect(allYears).not.toContain('Before the Storm');
		expect(allYears).not.toContain('After the Capitulation');
		expect(allYears).not.toContain('TSM Q2: Earnings, Guidance, and CAPEX All Revised Upward');
		expect(allYears).toContain('class="load-status" role="status" aria-live="polite"');

		const oldest = renderToStaticMarkup(<HomePage locale="en" year={null} sort="asc" />);
		expect(oldest.match(/class="post-card"/g)).toHaveLength(10);
		expect(oldest).toContain('Before the Storm');
		expect(oldest).not.toContain('Nasdaq 2026 Recap');

		const shortList = renderToStaticMarkup(<HomePage locale="en" year={2024} />);
		expect(shortList.match(/class="post-card"/g)).toHaveLength(3);
		expect(shortList).not.toContain('class="load-status"');
	});

	it('searches within the current year and tag and keeps q in archive links', () => {
		const html = renderToStaticMarkup(<HomePage locale="en" year={2026} query="OpenClaw" allEssays={essays} />);
		expect(html).toContain('id="archive-search-input"');
		expect(html).toContain('value="OpenClaw"');
		expect(html).toContain('Search posts');
		expect(html).toContain('Search titles, tags and text');
		expect(html).toContain('1 post');
		expect(html).toContain('AI Milestones Worth Remembering From 2026');
		expect(html).not.toContain('Nasdaq 2026 Recap');
		expect(html).toContain('year=2026&amp;q=OpenClaw');
		expect(html).toContain('aria-label="Clear search"');

		const wrongYear = renderToStaticMarkup(<HomePage locale="en" year={2024} query="OpenClaw" allEssays={essays} />);
		expect(wrongYear).toContain('No matching posts.');
		expect(wrongYear).toContain('0 posts');
		expect(wrongYear).not.toContain('AI Milestones Worth Remembering From 2026');

		const wrongTag = renderToStaticMarkup(<HomePage locale="en" year={2026} tag="investment" query="OpenClaw" allEssays={essays} />);
		expect(wrongTag).toContain('No matching posts.');
		expect(wrongTag).toContain('0 posts');

		const chinese = renderToStaticMarkup(<HomePage locale="zh" year={2026} query="不存在的关键词" allEssays={essays} />);
		expect(chinese).toContain('placeholder="搜索标题、摘要、标签和正文"');
		expect(chinese).toContain('aria-label="清除搜索"');
		expect(chinese).toContain('没有找到匹配的文章。');
	});

	it('renders an article with its chart, caption and next post', () => {
		const html = renderToStaticMarkup(<EssayPage locale="zh" slug="before-the-storm" allEssays={essays} />);
		expect(html).toContain('山雨欲来风满楼');
		expect(html).toContain('2022年1月25日');
		expect(html).toContain('class="article-figure"');
		expect(html).toContain('/charts/vgt-2022-01-25.png');
		expect(html).toContain('Vanguard Information Technology Index Fund ETF · 2005–2022');
		expect(html).toContain('下一篇');
		expect(html).toContain('/zh/essays/fed-put-and-the-fsdc-put');
		expect(html).not.toContain('rail-list');
	});

	it('shows the red-dot author note on the 2023-11-26 recession call and supports correct verdicts', () => {
		const year2023 = renderToStaticMarkup(<HomePage locale="en" year={2023} />);
		expect(year2023).toContain('When Will the US Enter a Recession?');
		expect(year2023).toContain('verdict-note verdict-wrong post-verdict');
		expect(year2023).toContain('Author’s note: this article’s view was later proven wrong.');

		const article = renderToStaticMarkup(<EssayPage locale="zh" slug="when-will-the-us-enter-a-recession" allEssays={essays} />);
		expect(article).toContain('<h1 class="article-title">美国何时陷入衰退？</h1>');
		expect(article).toContain('作者注：本文观点后来被证实为错误。');
		expect(article).toContain('class="verdict-note verdict-wrong article-verdict"');
		expect(article).toContain('class="verdict-dot" aria-hidden="true"');
		expect(article).toContain('/charts/us-yield-curve-2023-11-26.png');
		expect(article).toContain('/charts/fed-reverse-repo-2023-11-26.png');
		expect(article).toContain('/charts/excess-savings-2023-11-26.png');
		expect(article).toContain('class="article-figure-caption"');

		const correct = renderToStaticMarkup(<VerdictNote locale="en" verdict="correct" />);
		expect(correct).toContain('verdict-note verdict-correct');
		expect(correct).toContain('proven right');

		const wrong2023 = renderToStaticMarkup(<EssayPage locale="zh" slug="market-is-still-in-lalaland" allEssays={essays} />);
		expect(wrong2023).toContain('作者注：本文观点后来被证实为错误。');
		expect(wrong2023).toContain('class="verdict-note verdict-wrong article-verdict"');

		const right2025 = renderToStaticMarkup(<EssayPage locale="zh" slug="after-the-capitulation" allEssays={essays} />);
		expect(right2025).toContain('作者注：本文观点后来被证实为正确。');
		expect(right2025).toContain('class="verdict-note verdict-correct article-verdict"');
	});

	it('renders a synced article with its gallery in the archive and on its own page', () => {
		const remote: Essay = {
			...essays[0],
			slug: 'synced-remote-test',
			date: '2027-01-02',
			order: 2_000_000_000,
			title: { en: 'Synced from Aside', zh: '来自 Aside 的同步文章', fr: 'Synchronisé depuis Aside' },
			gallery: [{ url: '/media/ramblings/test/pixel.png', alt: { en: 'A chart', zh: '图表', fr: 'Un graphique' } }],
		};
		const archive = renderToStaticMarkup(<HomePage locale="en" year={2027} allEssays={[...essays, remote]} />);
		expect(archive).toContain('Synced from Aside');
		expect(archive).toContain('1 post');
		expect(archive).toContain('/essays/synced-remote-test');

		const article = renderToStaticMarkup(<EssayPage locale="fr" slug={remote.slug} allEssays={[remote]} />);
		expect(article).toContain('Synchronisé depuis Aside');
		expect(article).toContain('class="article-gallery article-gallery-single"');
		expect(article).toContain('href="/media/ramblings/test/pixel.png"');
		expect(article).toContain('alt="Un graphique"');
		expect(article).toContain('aria-label="Galerie d’images"');
		expect(article).toContain('Voir l’image 1: Un graphique');
	});

	it("renders the site chrome with the new brand name", () => {
		const html = renderToStaticMarkup(<SiteHeader locale="en" route={{ locale: 'en', page: 'home' }} search="?year=2022" />);
		expect(html).toContain('src="/icon.png"');
		expect(html).toContain('s blog</span>');
		expect(html).toContain('href="/zh?year=2022"');
		expect(html).toContain('href="/?year=2022"');
	});

	it('renders the five latest localized charts and marks Charts current in the header', () => {
		const expected = [
			['en', 'Charts', 'QQQ: Price and the Events That Shaped the Cycle', 'Open full size', 'Previous chart', 'Next chart', '/charts'],
			['zh', '图表', 'QQQ：走势与塑造周期的事件', '查看大图', '上一张图表', '下一张图表', '/zh/charts'],
			['fr', 'Graphiques', 'QQQ : le cours et les événements qui ont façonné le cycle', 'Voir en grand', 'Graphique précédent', 'Graphique suivant', '/fr/charts'],
		] as const;
		for (const [locale, title, chartTitle, openFullSize, previousChart, nextChart, href] of expected) {
			const page = renderToStaticMarkup(<ChartsPage locale={locale} />);
			expect(page).toContain(`<h1 id="charts-title" class="sr-only">${title}</h1>`);
			expect(page).not.toContain('charts-header');
			expect(page).not.toContain('charts-description');
			expect(page).not.toContain('A growing collection of charts');
			expect(page.match(/<figure class="chart-entry">/g)).toHaveLength(5);
			expect(page).toContain(chartTitle);
			expect(page).toContain(openFullSize);
			expect(page).toContain('href="/charts/qqq-price-events-2026-12-28.png"');
			expect(page).toContain('<picture>');
			expect(page).toContain('type="image/avif"');
			expect(page).toContain('type="image/webp"');
			expect(page).toContain('-1200.avif 1200w');
			expect(page).toContain('sizes="(max-width: 588px) calc(100vw - 88px), 500px"');
			expect(page).toContain('class="charts-own-section"');
			expect(page).toContain('class="finance-media-section"');
			expect(page).toContain('aria-roledescription="carousel"');
			expect(page.match(/class="chart-slide"/g)).toHaveLength(5);
			expect(page.match(/data-active="true"/g)).toHaveLength(1);
			expect(page.match(/data-active="false"/g)).toHaveLength(4);
			expect(page).toContain(`aria-label="${previousChart}"`);
			expect(page).toContain(`aria-label="${nextChart}"`);
			expect(page).toContain('class="chart-dots"');
			expect(page).not.toContain('vgt-2022-01-25');
			expect(page).not.toContain('fed-probabilities-2022');

			const header = renderToStaticMarkup(<SiteHeader locale={locale} route={{ locale, page: 'charts' }} />);
			expect(header).toContain(`href="${href}"`);
			expect(header).toContain('aria-current="page"');
			expect(header).toMatch(new RegExp(`class="site-nav-link"[^>]*aria-current="page">${title}</a>`));
		}
		const header = renderToStaticMarkup(<SiteHeader locale="en" route={{ locale: 'en', page: 'charts' }} />);
		expect(header).toContain('href="/zh/charts"');
		expect(header).toContain('href="/fr/charts"');
	});

	it('orders the top navigation Blog, Markets, Charts, About and marks the active section', () => {
		const cases = [
			{ locale: 'en', labels: ['Blog', 'Markets', 'Charts', 'About'], home: '/', markets: '/markets', charts: '/charts', about: '/about' },
			{ locale: 'zh', labels: ['博客', '市场', '图表', '关于'], home: '/zh', markets: '/zh/markets', charts: '/zh/charts', about: '/zh/about' },
			{ locale: 'fr', labels: ['Blog', 'Marchés', 'Graphiques', 'À propos'], home: '/fr', markets: '/fr/markets', charts: '/fr/charts', about: '/fr/about' },
		] as const;
		for (const { locale, labels, home, markets, charts, about } of cases) {
			const homeHeader = renderToStaticMarkup(<SiteHeader locale={locale} route={{ locale, page: 'home' }} />);
			const blogAt = homeHeader.indexOf(`>${labels[0]}</a>`);
			const marketsAt = homeHeader.indexOf(`>${labels[1]}</a>`);
			const chartsAt = homeHeader.indexOf(`>${labels[2]}</a>`);
			const aboutAt = homeHeader.indexOf(`>${labels[3]}</a>`);
			expect(blogAt).toBeGreaterThan(-1);
			expect(blogAt).toBeLessThan(marketsAt);
			expect(marketsAt).toBeLessThan(chartsAt);
			expect(chartsAt).toBeLessThan(aboutAt);
			expect(homeHeader).toContain(`href="${home}"`);
			expect(homeHeader).toContain(`href="${markets}"`);
			expect(homeHeader).toContain(`href="${charts}"`);
			expect(homeHeader).toContain(`href="${about}"`);
			expect(homeHeader).toContain(`aria-current="page">${labels[0]}</a>`);
			const essayHeader = renderToStaticMarkup(<SiteHeader locale={locale} route={{ locale, page: 'essay', slug: 'before-the-storm' }} />);
			expect(essayHeader).toContain(`aria-current="page">${labels[0]}</a>`);
			const marketsHeader = renderToStaticMarkup(<SiteHeader locale={locale} route={{ locale, page: 'markets' }} />);
			expect(marketsHeader).toContain(`aria-current="page">${labels[1]}</a>`);
			for (const page of ['markets-macro', 'markets-major-companies'] as const) {
				const marketsSubpageHeader = renderToStaticMarkup(<SiteHeader locale={locale} route={{ locale, page }} />);
				expect(marketsSubpageHeader).toContain(`aria-current="page">${labels[1]}</a>`);
			}
			const chartsHeader = renderToStaticMarkup(<SiteHeader locale={locale} route={{ locale, page: 'charts' }} />);
			expect(chartsHeader).toContain(`aria-current="page">${labels[2]}</a>`);
			const aboutHeader = renderToStaticMarkup(<SiteHeader locale={locale} route={{ locale, page: 'about' }} />);
			expect(aboutHeader).toContain(`aria-current="page">${labels[3]}</a>`);
		}
	});

	it("capitalizes Kertin in the footer copyright", () => {
		const html = renderToStaticMarkup(<SiteFooter locale="en" />);
		expect(html).toContain('Kertin');
		expect(html).toContain('s blog');
	});

	it('marks posts as coauthored by AI and not investment advice', () => {
		const footerEn = renderToStaticMarkup(<SiteFooter locale="en" />);
		expect(footerEn).toContain('All posts are coauthored by AI.');
		expect(footerEn).toContain('not investment advice');
		const footerZh = renderToStaticMarkup(<SiteFooter locale="zh" />);
		expect(footerZh).toContain('这里的所有文章均由 AI 共同撰写。');
		expect(footerZh).toContain('这不是投资建议，只是个人记录。');
		const footerFr = renderToStaticMarkup(<SiteFooter locale="fr" />);
		expect(footerFr).toContain('co-écrits avec l’IA');
		expect(footerFr).toContain('conseils d’investissement');
		const article = renderToStaticMarkup(<EssayPage locale="en" slug="before-the-storm" allEssays={essays} />);
		expect(article).toContain('Coauthored by AI.');
		expect(article).toContain('Personal record, not investment advice.');
	});

	it('labels the site as agent-friendly and links the agent resources', () => {
		const english = renderToStaticMarkup(<SiteFooter locale="en" />);
		expect(english).toContain('This is an agent-friendly site.');
		expect(english).toContain('href="/llms.txt"');
		expect(english).toContain('href="/agent-index.json"');
		expect(renderToStaticMarkup(<SiteFooter locale="zh" />)).toContain('这是一个 agent-friendly 站点。');
		expect(renderToStaticMarkup(<SiteFooter locale="fr" />)).toContain('Ce site est agent-friendly.');
	});
});
