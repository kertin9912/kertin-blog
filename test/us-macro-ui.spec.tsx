import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import UsMacroMiniChart from '../src/client/components/UsMacroMiniChart';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';
import {
	formatUsMacroDelta,
	formatUsMacroMonthYear,
	formatUsMacroObservationDate,
	formatUsMacroValue,
} from '../src/client/lib/usMacro';
import MarketsPage from '../src/client/pages/MarketsPage';
import { US_MACRO_GROUPS, US_MACRO_METRICS, US_MACRO_SUMMARY_IDS } from '../src/shared/usMacro';

describe('U.S. macro formatting and copy', () => {
	it('formats values, deltas and observation periods by frequency and locale', () => {
		expect(formatUsMacroValue('payrolls', -6, 'en')).toBe('−6k');
		expect(formatUsMacroValue('jobOpenings', 7739, 'en')).toBe('7,739k');
		expect(formatUsMacroValue('cpi', 3.68, 'en')).toBe('3.68%');
		expect(formatUsMacroValue('consumerSentiment', 51.5, 'en')).toBe('51.5');
		expect(formatUsMacroDelta('unemployment', -0.1, 'en')).toBe('−0.1 pp');
		expect(formatUsMacroDelta('payrolls', -150, 'en')).toBe('−150k');
		expect(formatUsMacroObservationDate('gdp', '2026-07-01', 'en')).toBe('2026 Q3');
		expect(formatUsMacroObservationDate('gdp', '2026-07-01', 'fr')).toBe('2026 T3');
		expect(formatUsMacroObservationDate('cpi', '2026-11-01', 'zh')).toContain('2026年11月');
		expect(formatUsMacroMonthYear('2021-01-01', 'fr')).toContain('2021');
	});

	it('has all 22 metric labels, five groups and four headline readings in every language', () => {
		for (const locale of LOCALES) {
			const copy = getCopy(locale).macro.dashboard;
			expect(copy.title).toBeTruthy();
			expect(copy.intro).toContain('→');
			expect(copy.methodItems).toHaveLength(5);
			for (const group of US_MACRO_GROUPS) {
				expect(copy.groups[group].title).toBeTruthy();
				expect(copy.groups[group].description).toBeTruthy();
			}
			for (const metric of US_MACRO_METRICS) {
				expect(copy.metrics[metric.id].label).toBeTruthy();
				expect(copy.metrics[metric.id].detail).toBeTruthy();
			}
			for (const id of US_MACRO_SUMMARY_IDS) {
				expect(copy.headline[id].label).toBeTruthy();
				expect(copy.headline[id].detail).toBeTruthy();
			}
		}
	});
});

describe('U.S. macro dashboard on the Markets page', () => {
	it('is integrated after the existing nowcast cards with its own localized loading state and FRED source', () => {
		for (const locale of LOCALES) {
			const copy = getCopy(locale).macro.dashboard;
			const html = renderToStaticMarkup(<MarketsPage locale={locale} />);
			expect(html).toContain('class="macro-card us-macro-dashboard"');
			expect(html).toContain('id="us-macro-title"');
			expect(html).toContain(copy.title);
			expect(html).toContain(copy.eyebrow);
			expect(html).toContain(copy.intro);
			expect(html).toContain(copy.loading);
			expect(html).toContain('href="https://fred.stlouisfed.org/"');
			expect(html.indexOf('id="gdpnow-title"')).toBeLessThan(html.indexOf('id="us-macro-title"'));
			expect(html).toContain(copy.sourceLink);
		}
	});

	it('renders bar and line mini charts with accessible labels', () => {
		const points = [
			{ date: '2021-01-01', value: -6 },
			{ date: '2021-02-01', value: 12 },
			{ date: '2021-03-01', value: 4 },
		];
		const bars = renderToStaticMarkup(
			<UsMacroMiniChart points={points} kind="bar" label="Payroll path" />,
		);
		expect(bars).toContain('role="img"');
		expect(bars).toContain('aria-label="Payroll path"');
		expect(bars.match(/<rect /gu)).toHaveLength(3);
		const line = renderToStaticMarkup(
			<UsMacroMiniChart points={points} kind="line" label="Payroll path" />,
		);
		expect(line).toContain('aria-label="Payroll path"');
		expect(line).toContain('class="us-macro-chart-line"');
		expect(line).toContain('<circle');
		expect(line).not.toContain('<rect ');
	});
});
