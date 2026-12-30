import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';
import MarketsPage from '../src/client/pages/MarketsPage';
import {
	STRATEGY_B_TARGETS,
	strategyBRatingFromUpside,
	strategyBTargetPrice,
	strategyBUpside,
} from '../src/shared/strategyB';

const TARGET_PRICE = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	maximumFractionDigits: 0,
});

describe('Strategy B targets and ratings', () => {
	it('covers the 11 approved companies and keeps target prices and ratings internally consistent', () => {
		expect(STRATEGY_B_TARGETS.map((target) => target.ticker)).toEqual([
			'NVDA', 'GOOG', 'AMZN', 'MSFT', 'META', 'AAPL', 'LLY', 'BRK.B', 'AVGO', 'TSM', 'AMD',
		]);
		for (const target of STRATEGY_B_TARGETS) {
			expect(target.targetPrice).toBe(strategyBTargetPrice(target.eps, target.targetPE));
			expect(target.rating).toBe(strategyBRatingFromUpside(strategyBUpside(target)));
			expect(target.reviewPrice).toBeGreaterThan(0);
		}
	});

	it('renders personal targets and ratings between the price chart and the macro stack in all locales', () => {
		for (const locale of LOCALES) {
			const copy = getCopy(locale).strategyB;
			const html = renderToStaticMarkup(<MarketsPage locale={locale} />);
			expect(html).toContain('class="macro-card strategy-b-scorecard"');
			expect(html).toContain('id="strategy-b-title"');
			expect(html).toContain(copy.title.replaceAll('&', '&amp;'));
			expect(html).toContain(copy.intro);
			expect(html.match(/class="strategy-b-item"/gu)).toHaveLength(11);
			expect(copy.methodItems).toHaveLength(4);
			for (const target of STRATEGY_B_TARGETS) {
				expect(html).toContain(target.ticker);
				expect(html).toContain(target.name);
				expect(html).toContain(TARGET_PRICE.format(target.targetPrice));
				expect(html).toContain(copy.ratings[target.rating]);
				expect(html).toContain(copy.latestRelease.replace('{period}', target.latestRelease));
			}
			expect(html.indexOf('class="market-price"')).toBeLessThan(html.indexOf('class="macro-card strategy-b-scorecard"'));
			expect(html.indexOf('class="macro-card strategy-b-scorecard"')).toBeLessThan(html.indexOf('class="market-macro"'));
		}
	});

	it('keeps the upside rating boundaries aligned with the disclosed scale', () => {
		expect(strategyBRatingFromUpside(30)).toBe('strongBuy');
		expect(strategyBRatingFromUpside(29.99)).toBe('buy');
		expect(strategyBRatingFromUpside(15)).toBe('buy');
		expect(strategyBRatingFromUpside(14.99)).toBe('hold');
		expect(strategyBRatingFromUpside(-10)).toBe('hold');
		expect(strategyBRatingFromUpside(-10.01)).toBe('reduce');
		expect(strategyBRatingFromUpside(-20)).toBe('reduce');
		expect(strategyBRatingFromUpside(-20.01)).toBe('sell');
	});
});
