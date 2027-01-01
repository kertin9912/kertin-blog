import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';
import MajorCompaniesPage from '../src/client/pages/MajorCompaniesPage';
import {
	MAJOR_COMPANY_TARGETS,
	majorCompanyRatingFromUpside,
	majorCompanyTargetPrice,
	majorCompanyUpside,
} from '../src/shared/majorCompanies';

const TARGET_PRICE = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	maximumFractionDigits: 0,
});

describe('Major Companies targets and ratings', () => {
	it('covers the 11 approved companies and keeps target prices and ratings internally consistent', () => {
		expect(MAJOR_COMPANY_TARGETS.map((target) => target.ticker)).toEqual([
			'NVDA', 'GOOG', 'AMZN', 'MSFT', 'META', 'AAPL', 'LLY', 'BRK.B', 'AVGO', 'TSM', 'AMD',
		]);
		for (const target of MAJOR_COMPANY_TARGETS) {
			expect(target.targetPrice).toBe(majorCompanyTargetPrice(target.eps, target.targetPE));
			expect(target.rating).toBe(majorCompanyRatingFromUpside(majorCompanyUpside(target)));
			expect(target.reviewPrice).toBeGreaterThan(0);
		}
	});

	it('renders personal targets and ratings on the Major Companies page in all locales', () => {
		for (const locale of LOCALES) {
			const copy = getCopy(locale).majorCompanies;
			const html = renderToStaticMarkup(<MajorCompaniesPage locale={locale} />);
			expect(html).toContain('<h1 id="markets-title" class="sr-only">' + copy.title + '</h1>');
			expect(html).toContain('class="macro-card major-companies-scorecard"');
			expect(html).toContain('id="major-companies-title"');
			expect(html).toContain(copy.title.replaceAll('&', '&amp;'));
			expect(html).toContain(copy.intro);
			expect(html.match(/class="major-companies-item"/gu)).toHaveLength(11);
			expect(copy.methodItems).toHaveLength(4);
			for (const target of MAJOR_COMPANY_TARGETS) {
				expect(html).toContain(target.ticker);
				expect(html).toContain(target.name);
				expect(html).toContain(TARGET_PRICE.format(target.targetPrice));
				expect(html).toContain(copy.ratings[target.rating]);
				expect(html).toContain(copy.latestRelease.replace('{period}', target.latestRelease));
			}
			expect(html).not.toContain('class="market-price"');
			expect(html).not.toContain('class="market-macro"');
			expect(html).not.toContain('class="macro-card us-macro-dashboard"');
			expect(JSON.stringify(copy)).not.toMatch(/strategy b/iu);
		}
	});

	it('keeps the upside rating boundaries aligned with the disclosed scale', () => {
		expect(majorCompanyRatingFromUpside(30)).toBe('strongBuy');
		expect(majorCompanyRatingFromUpside(29.99)).toBe('buy');
		expect(majorCompanyRatingFromUpside(15)).toBe('buy');
		expect(majorCompanyRatingFromUpside(14.99)).toBe('hold');
		expect(majorCompanyRatingFromUpside(-10)).toBe('hold');
		expect(majorCompanyRatingFromUpside(-10.01)).toBe('reduce');
		expect(majorCompanyRatingFromUpside(-20)).toBe('reduce');
		expect(majorCompanyRatingFromUpside(-20.01)).toBe('sell');
	});
});
