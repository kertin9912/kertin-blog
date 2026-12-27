import type { Essay, EssayTopic } from '../content';
import { ESSAY_TOPICS, essays } from '../content';
import type { Locale } from './locale';
import { routePath } from './routes';

export type ArchiveState = { year: number | null; tag: EssayTopic | null };

export function essayYear(essay: Pick<Essay, 'date'>) {
	return Number(essay.date.slice(0, 4));
}

export function essaysInYear(year: number) {
	return essays.filter((essay) => essayYear(essay) === year);
}

export function archivePosts(year: number | null, tag: EssayTopic | null) {
	return essays.filter((essay) => (year === null || essayYear(essay) === year) && (tag === null || essay.topics.includes(tag)));
}

export function latestArchiveYear() {
	return Math.max(...essays.map(essayYear));
}

export function archiveYears(nowYear = new Date().getFullYear()) {
	const earliest = Math.min(...essays.map(essayYear));
	const latest = Math.max(nowYear, latestArchiveYear());
	return Array.from({ length: latest - earliest + 1 }, (_, index) => latest - index);
}

export function resolveArchiveState(search: string, nowYear = new Date().getFullYear()): ArchiveState {
	const params = new URLSearchParams(search);
	const requestedTag = params.get('tag');
	const tag = requestedTag && (ESSAY_TOPICS as readonly string[]).includes(requestedTag) ? requestedTag as EssayTopic : null;
	const value = params.get('year');
	if (value === 'all') return { year: null, tag };
	if (value && /^\d{4}$/u.test(value)) {
		const requested = Number(value);
		if (archiveYears(nowYear).includes(requested)) return { year: requested, tag };
	}
	if (tag) return { year: null, tag };
	return { year: latestArchiveYear(), tag };
}

export function yearHref(locale: Locale, year: number | null, tag: EssayTopic | null = null) {
	const params = new URLSearchParams();
	if (year === null) {
		if (!tag) params.set('year', 'all');
	} else {
		params.set('year', String(year));
	}
	if (tag) params.set('tag', tag);
	const query = params.toString();
	return `${routePath(locale, 'home')}${query ? `?${query}` : ''}`;
}

export function tagHref(locale: Locale, tag: EssayTopic | null) {
	return yearHref(locale, null, tag);
}
