import type { Locale } from './locale';

export function formatDate(isoDate: string, locale: Locale) {
	return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatMonthDay(isoDate: string, locale: Locale) {
	return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
		month: locale === 'zh' ? 'numeric' : 'short',
		day: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatNumber(value: number, minimumIntegerDigits = 2) {
	return String(value).padStart(minimumIntegerDigits, '0');
}

export function dateParts(isoDate: string, locale: Locale) {
	const date = new Date(`${isoDate}T00:00:00Z`);
	return {
		day: String(date.getUTCDate()).padStart(2, '0'),
		month: new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', { month: 'short', timeZone: 'UTC' })
			.format(date)
			.replace('.', '')
			.toUpperCase(),
	};
}

export function readingLabel(minutes: number, locale: Locale) {
	return locale === 'zh' ? `${minutes} 分钟` : `${minutes} min read`;
}

export function postCountLabel(count: number, locale: Locale) {
	if (locale === 'zh') return `${count} 篇`;
	return `${count} ${count === 1 ? 'post' : 'posts'}`;
}
