import { HTML_LANG, type Locale } from './locale';

export function formatDate(isoDate: string, locale: Locale) {
	return new Intl.DateTimeFormat(HTML_LANG[locale], {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatListDate(isoDate: string, locale: Locale) {
	const date = new Date(`${isoDate}T00:00:00Z`);
	const intlLocale = locale === 'en' ? 'en-US' : locale === 'fr' ? 'fr-FR' : HTML_LANG[locale];
	const formatted = new Intl.DateTimeFormat(intlLocale, {
		year: 'numeric',
		month: locale === 'en' || locale === 'fr' ? 'short' : 'long',
		day: 'numeric',
		timeZone: 'UTC',
	}).format(date);
	return locale === 'en' ? formatted.replace(',', '') : formatted;
}

export function formatMonthDay(isoDate: string, locale: Locale) {
	return new Intl.DateTimeFormat(HTML_LANG[locale], {
		month: locale === 'zh' ? 'numeric' : 'short',
		day: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatMonthYear(isoDate: string, locale: Locale) {
	return new Intl.DateTimeFormat(HTML_LANG[locale], {
		year: 'numeric',
		month: locale === 'zh' ? 'long' : 'short',
		timeZone: 'UTC',
	}).format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatNumber(value: number, minimumIntegerDigits = 2) {
	return String(value).padStart(minimumIntegerDigits, '0');
}

export function readingLabel(minutes: number, locale: Locale) {
	if (locale === 'zh') return `${minutes} 分钟`;
	if (locale === 'fr') return `${minutes} min de lecture`;
	return `${minutes} min read`;
}

export function postCountLabel(count: number, locale: Locale) {
	if (locale === 'zh') return `${count} 篇`;
	if (locale === 'fr') return `${count} ${count > 1 ? 'articles' : 'article'}`;
	return `${count} ${count === 1 ? 'post' : 'posts'}`;
}
