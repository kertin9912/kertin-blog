import { getCopy } from './i18n';
import { HTML_LANG, type Locale } from './locale';
import type { InflationMeasure, InflationMode } from '../../shared/macro';

const MEASURE_KEYS = {
	'CPI': 'cpi',
	'Core CPI': 'coreCpi',
	'PCE': 'pce',
	'Core PCE': 'corePce',
} as const satisfies Record<InflationMeasure, string>;

function intlLocale(locale: Locale) {
	return locale === 'en' ? 'en-US' : locale === 'fr' ? 'fr-FR' : HTML_LANG[locale];
}

export function formatMacroPercent(value: number | null | undefined, digits = 2) {
	if (value == null || !Number.isFinite(value)) return '—';
	return `${value.toFixed(digits).replace('-', '−')}%`;
}

export function formatMacroChange(value: number) {
	if (!Number.isFinite(value)) return '—';
	const sign = value > 0 ? '+' : value < 0 ? '−' : '';
	return `${sign}${Math.abs(value).toFixed(2)} pp`;
}

export function inflationMeasureLabel(measure: InflationMeasure, locale: Locale) {
	return getCopy(locale).macro.inflation.measures[MEASURE_KEYS[measure]];
}

export function formatQuarter(quarter: string, locale: Locale) {
	const match = /^(\d{4}):Q([1-4])$/.exec(quarter);
	if (!match) return quarter;
	return getCopy(locale).macro.gdpnow.quarter
		.replace('{year}', match[1]!)
		.replace('{quarter}', match[2]!);
}

export function formatNowcastTarget(target: string, mode: InflationMode, locale: Locale) {
	if (mode === 'quarter') return formatQuarter(target, locale);
	const match = /^(\d{4})-(\d{1,2})$/.exec(target);
	if (!match) return target;
	return new Intl.DateTimeFormat(intlLocale(locale), {
		year: 'numeric',
		month: locale === 'en' || locale === 'fr' ? 'short' : 'long',
		timeZone: 'UTC',
	}).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)));
}
