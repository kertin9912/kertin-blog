import { formatListDate } from './format';
import { HTML_LANG, type Locale } from './locale';
import { formatQuarter } from './macro';
import {
	usMacroDescriptor,
	type UsMacroMetricId,
} from '../../shared/usMacro';

function intlLocale(locale: Locale) {
	return locale === 'en' ? 'en-US' : locale === 'fr' ? 'fr-FR' : HTML_LANG[locale];
}

function fixed(value: number, digits: number, locale: Locale) {
	return new Intl.NumberFormat(intlLocale(locale), {
		minimumFractionDigits: digits,
		maximumFractionDigits: digits,
	}).format(value).replace('-', '−');
}

export function formatUsMacroValue(id: UsMacroMetricId, value: number, locale: Locale) {
	if (!Number.isFinite(value)) return '—';
	const descriptor = usMacroDescriptor(id);
	const body = fixed(value, descriptor.precision, locale);
	if (descriptor.unit === 'percent') return `${body}%`;
	if (descriptor.unit === 'thousands') return `${body}k`;
	return body;
}

export function formatUsMacroDelta(id: UsMacroMetricId, delta: number | null, locale: Locale) {
	if (delta == null || !Number.isFinite(delta)) return '';
	const descriptor = usMacroDescriptor(id);
	const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
	const body = fixed(Math.abs(delta), descriptor.precision, locale);
	if (descriptor.unit === 'percent') return `${sign}${body} pp`;
	if (descriptor.unit === 'thousands') return `${sign}${body}k`;
	return `${sign}${body} pts`;
}

export function formatUsMacroMonthYear(date: string, locale: Locale) {
	return new Intl.DateTimeFormat(intlLocale(locale), {
		year: 'numeric',
		month: locale === 'en' || locale === 'fr' ? 'short' : 'long',
		timeZone: 'UTC',
	}).format(new Date(`${date}T00:00:00Z`));
}

export function formatUsMacroObservationDate(id: UsMacroMetricId, date: string, locale: Locale) {
	const descriptor = usMacroDescriptor(id);
	if (descriptor.frequency === 'monthly') return formatUsMacroMonthYear(date, locale);
	if (descriptor.frequency === 'quarterly') {
		const month = Number(date.slice(5, 7));
		return formatQuarter(`${date.slice(0, 4)}:Q${Math.floor((month - 1) / 3) + 1}`, locale);
	}
	return formatListDate(date, locale);
}
