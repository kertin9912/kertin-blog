import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MarketsPage from '../src/client/pages/MarketsPage';
import { getCopy } from '../src/client/lib/i18n';
import { formatMacroChange, formatMacroPercent, formatNowcastTarget, formatQuarter, inflationMeasureLabel } from '../src/client/lib/macro';
import { LOCALES } from '../src/client/lib/locale';

describe('macro card formatting', () => {
	it('formats percentages, revisions and quarterly labels for each locale', () => {
		expect(formatMacroPercent(3.4049)).toBe('3.40%');
		expect(formatMacroPercent(0.78, 1)).toBe('0.8%');
		expect(formatMacroPercent(-0.2)).toBe('−0.20%');
		expect(formatMacroPercent(null)).toBe('—');
		expect(formatMacroChange(-0.69)).toBe('−0.69 pp');
		expect(formatMacroChange(0.12)).toBe('+0.12 pp');
		expect(formatNowcastTarget('2026-12', 'year', 'en')).toBe('Dec 2026');
		expect(formatNowcastTarget('2026-12', 'year', 'zh')).toBe('2026年12月');
		expect(formatNowcastTarget('2026-12', 'year', 'fr')).toContain('2026');
		expect(formatNowcastTarget('2026:Q4', 'quarter', 'en')).toBe('2026 Q4');
		expect(formatNowcastTarget('2026:Q4', 'quarter', 'zh')).toBe('2026 年 Q4');
		expect(formatNowcastTarget('2026:Q4', 'quarter', 'fr')).toBe('2026 T4');
		expect(formatQuarter('2026:Q4', 'fr')).toBe('2026 T4');
		expect(inflationMeasureLabel('Core PCE', 'en')).toBe('Core PCE');
		expect(inflationMeasureLabel('Core PCE', 'zh')).toBe('核心 PCE');
		expect(inflationMeasureLabel('Core PCE', 'fr')).toBe('PCE de base');
	});
});

describe('macro cards on the Markets page', () => {
	it('renders both localized Fed cards with loading states and official source links', () => {
		for (const locale of LOCALES) {
			const copy = getCopy(locale).macro;
			const html = renderToStaticMarkup(<MarketsPage locale={locale} />);
			expect(html).toContain('class="market-macro"');
			expect(html).toContain('id="inflation-nowcast-title"');
			expect(html).toContain(copy.inflation.title);
			expect(html).toContain(copy.inflation.eyebrow);
			expect(html).toContain('id="gdpnow-title"');
			expect(html).toContain(copy.gdpnow.title);
			expect(html).toContain(copy.gdpnow.eyebrow);
			expect(html.match(new RegExp(copy.loading, 'gu'))).toHaveLength(2);
			expect(html).toContain('href="https://www.clevelandfed.org/indicators-and-data/inflation-nowcasting"');
			expect(html).toContain('href="https://www.atlantafed.org/research-and-data/data/gdpnow"');
			expect(html).not.toContain('<figure class="chart-entry">');
		}
	});
});
