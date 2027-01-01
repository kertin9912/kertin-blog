import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MarketsPage from '../src/client/pages/MarketsPage';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';

describe('Markets page pulse modules', () => {
	it('places localized market sessions and event countdown cards after prices on the Overview page', () => {
		for (const locale of LOCALES) {
			const copy = getCopy(locale).marketPulse;
			const html = renderToStaticMarkup(<MarketsPage locale={locale} />);
			expect(html.match(/class="macro-card market-pulse-card/gu)).toHaveLength(2);
			expect(html).toContain('class="market-pulse"');
			expect(html).toContain('class="market-pulse-grid"');
			expect(html).toContain(`id="market-sessions-title" class="macro-title">${copy.sessions.title}</h2>`);
			expect(html).toContain(`id="market-countdown-title" class="macro-title">${copy.events.title}</h2>`);
			expect(html).toContain(copy.sessions.eyebrow);
			expect(html).toContain(copy.events.eyebrow);
			expect(html).toContain(copy.sessions.loading);
			expect(html).toContain(copy.events.loading);
			expect(html).toContain(copy.sessions.live);
			expect(html).toContain(copy.events.timezone);
			expect(html).not.toContain('Payday');
			expect(html).not.toContain('PAYDAY');
			const priceIndex = html.indexOf('id="market-price-title"');
			const sessionsIndex = html.indexOf('id="market-sessions-title"');
			const countdownIndex = html.indexOf('id="market-countdown-title"');
			expect(priceIndex).toBeGreaterThan(-1);
			expect(priceIndex).toBeLessThan(sessionsIndex);
			expect(sessionsIndex).toBeLessThan(countdownIndex);
			expect(html).not.toContain('class="market-macro"');
			expect(html).not.toContain('class="macro-card us-macro-dashboard"');
			expect(html).not.toContain('class="macro-card major-companies-scorecard"');
		}
	});
});
