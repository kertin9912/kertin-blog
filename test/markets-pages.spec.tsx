import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';
import { routePath } from '../src/client/lib/routes';
import MacroPage from '../src/client/pages/MacroPage';
import MajorCompaniesPage from '../src/client/pages/MajorCompaniesPage';
import MarketsPage from '../src/client/pages/MarketsPage';

describe('split Markets pages', () => {
	it('renders three localized tabs and marks the active page', () => {
		for (const locale of LOCALES) {
			const c = getCopy(locale).markets;
			const tabs = [
				{ page: 'markets' as const, label: c.tabs.overview, html: renderToStaticMarkup(<MarketsPage locale={locale} />), title: c.title },
				{ page: 'markets-macro' as const, label: c.tabs.macro, html: renderToStaticMarkup(<MacroPage locale={locale} />), title: c.macro.title },
				{ page: 'markets-major-companies' as const, label: c.tabs.majorCompanies, html: renderToStaticMarkup(<MajorCompaniesPage locale={locale} />), title: c.majorCompanies.title },
			];
			for (const active of tabs) {
				expect(active.html).toContain('class="markets-page"');
				expect(active.html).toContain(`<h1 id="markets-title" class="sr-only">${active.title}</h1>`);
				expect(active.html).toContain(`class="markets-nav" aria-label="${c.navLabel}"`);
				for (const tab of tabs) {
					const href = routePath(locale, tab.page);
					expect(active.html).toContain(tab.page === active.page
						? `<a class="markets-nav-link" href="${href}" aria-current="page">${tab.label}</a>`
						: `<a class="markets-nav-link" href="${href}">${tab.label}</a>`);
				}
			}
		}
	});

	it('keeps each module on its intended page', () => {
		const overview = renderToStaticMarkup(<MarketsPage locale="en" />);
		expect(overview).toContain('class="market-price"');
		expect(overview).toContain('class="market-pulse"');
		expect(overview).not.toContain('class="market-macro"');
		expect(overview).not.toContain('class="macro-card us-macro-dashboard"');
		expect(overview).not.toContain('class="macro-card major-companies-scorecard"');

		const macro = renderToStaticMarkup(<MacroPage locale="en" />);
		expect(macro).toContain('class="market-macro"');
		expect(macro).toContain('id="inflation-nowcast-title"');
		expect(macro).toContain('id="gdpnow-title"');
		expect(macro).toContain('class="macro-card us-macro-dashboard"');
		expect(macro).not.toContain('class="market-price"');
		expect(macro).not.toContain('class="market-pulse"');
		expect(macro).not.toContain('major-companies-scorecard');

		const companies = renderToStaticMarkup(<MajorCompaniesPage locale="en" />);
		expect(companies).toContain('class="macro-card major-companies-scorecard"');
		expect(companies).not.toContain('class="market-price"');
		expect(companies).not.toContain('class="market-pulse"');
		expect(companies).not.toContain('class="market-macro"');
		expect(companies).not.toContain('class="macro-card us-macro-dashboard"');
	});
});
