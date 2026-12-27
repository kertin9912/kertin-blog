import type { Essay } from '../content';
import { essays } from '../content';
import type { Locale } from './locale';
import { routePath } from './routes';

export function essayYear(essay: Pick<Essay, 'date'>) {
	return Number(essay.date.slice(0, 4));
}

export function essaysInYear(year: number) {
	return essays.filter((essay) => essayYear(essay) === year);
}

export function latestArchiveYear() {
	return Math.max(...essays.map(essayYear));
}

export function archiveYears(nowYear = new Date().getFullYear()) {
	const earliest = Math.min(...essays.map(essayYear));
	const latest = Math.max(nowYear, latestArchiveYear());
	return Array.from({ length: latest - earliest + 1 }, (_, index) => latest - index);
}

export function selectedArchiveYear(search: string, nowYear = new Date().getFullYear()) {
	const value = new URLSearchParams(search).get('year');
	if (value && /^\d{4}$/u.test(value)) {
		const requested = Number(value);
		if (archiveYears(nowYear).includes(requested)) return requested;
	}
	return latestArchiveYear();
}

export function yearHref(locale: Locale, year: number) {
	return `${routePath(locale, 'home')}?year=${year}`;
}
