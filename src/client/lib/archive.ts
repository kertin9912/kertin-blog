import type { EssayRecord, EssayTopic } from '../content/catalog';
import { ESSAY_TOPICS, essays } from '../content/catalog';
import type { Locale } from './locale';
import { routePath } from './routes';

export const SORT_ORDERS = ['asc', 'desc'] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];
export type ArchiveState = { year: number | null; tag: EssayTopic | null; sort: SortOrder };
export const ARCHIVE_PAGE_SIZE = 10;

export function nextArchiveCount(visible: number, total: number) {
	return Math.min(visible + ARCHIVE_PAGE_SIZE, total);
}

export function essayYear(essay: Pick<EssayRecord, 'date'>) {
	return Number(essay.date.slice(0, 4));
}

export function essaysInYear(year: number, source: EssayRecord[] = essays) {
	return source.filter((essay) => essayYear(essay) === year);
}

export function archivePosts(year: number | null, tag: EssayTopic | null, sort: SortOrder = 'desc', source: EssayRecord[] = essays) {
	const filtered = source.filter((essay) => (year === null || essayYear(essay) === year) && (tag === null || essay.topics.includes(tag)));
	return filtered.sort((left, right) => {
		const chronological = left.date.localeCompare(right.date) || left.order - right.order;
		return sort === 'desc' ? -chronological : chronological;
	});
}

export function latestArchiveYear(source: EssayRecord[] = essays) {
	return Math.max(...source.map(essayYear));
}

export function archiveYears(nowYear = new Date().getFullYear(), source: EssayRecord[] = essays) {
	const earliest = Math.min(...source.map(essayYear));
	const latest = Math.max(nowYear, latestArchiveYear(source));
	return Array.from({ length: latest - earliest + 1 }, (_, index) => latest - index);
}

export function resolveArchiveState(search: string, nowYear = new Date().getFullYear(), source: EssayRecord[] = essays): ArchiveState {
	const params = new URLSearchParams(search);
	const requestedTag = params.get('tag');
	const tag = requestedTag && (ESSAY_TOPICS as readonly string[]).includes(requestedTag) ? requestedTag as EssayTopic : null;
	const sort: SortOrder = params.get('sort') === 'asc' ? 'asc' : 'desc';
	const value = params.get('year');
	if (value === 'all') return { year: null, tag, sort };
	if (value && /^\d{4}$/u.test(value)) {
		const requested = Number(value);
		if (archiveYears(nowYear, source).includes(requested)) return { year: requested, tag, sort };
	}
	if (tag) return { year: null, tag, sort };
	return { year: latestArchiveYear(source), tag, sort };
}

export function yearHref(locale: Locale, year: number | null, tag: EssayTopic | null = null, sort: SortOrder = 'desc') {
	const params = new URLSearchParams();
	if (year === null) {
		if (!tag) params.set('year', 'all');
	} else {
		params.set('year', String(year));
	}
	if (tag) params.set('tag', tag);
	if (sort === 'asc') params.set('sort', 'asc');
	const query = params.toString();
	return `${routePath(locale, 'home')}${query ? `?${query}` : ''}`;
}

export function tagHref(locale: Locale, tag: EssayTopic | null, sort: SortOrder = 'desc') {
	return yearHref(locale, null, tag, sort);
}
