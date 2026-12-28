import type { EssayRecord } from '../content/catalog';
import type { Locale } from './locale';

const loaders = import.meta.glob<Record<string, string>>('../../../content/search/*.json', { import: 'default' });
const pending = new Map<Locale, Promise<Record<string, string>>>();

/** The full-text index is a separate chunk fetched only after search gets focus or input. */
export function loadSearchIndex(locale: Locale): Promise<Record<string, string>> {
	let request = pending.get(locale);
	if (!request) {
		const loader = loaders[`../../../content/search/${locale}.json`];
		if (!loader) return Promise.reject(new Error(`Missing search index for ${locale}.`));
		request = loader();
		pending.set(locale, request);
		request.catch(() => pending.delete(locale));
	}
	return request;
}

export function normalizeSearchText(value: string) {
	return value
		.normalize('NFKD')
		.replace(/\p{M}+/gu, '')
		.toLocaleLowerCase('en')
		.replace(/[\p{P}\p{S}]+/gu, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export type SearchEntry = { essay: EssayRecord; haystack: string };

export function buildSearchIndex(posts: EssayRecord[], locale: Locale, contentBySlug?: Record<string, string>): SearchEntry[] {
	return posts.map((essay) => {
		const metadata = normalizeSearchText([
			essay.title[locale],
			essay.summary[locale],
			essay.tags[locale].join(' '),
			essay.slug.replace(/-/g, ' '),
			essay.date,
		].join(' '));
		const loaded = contentBySlug?.[essay.slug];
		const inline = essay.content ? normalizeSearchText(essay.content[locale]) : '';
		return { essay, haystack: `${metadata} ${loaded ?? ''} ${inline}`.trim() };
	});
}

export function filterSearchIndex(index: SearchEntry[], query: string): EssayRecord[] {
	const terms = normalizeSearchText(query).split(' ').filter(Boolean);
	if (terms.length === 0) return index.map((entry) => entry.essay);
	return index
		.filter((entry) => terms.every((term) => entry.haystack.includes(term)))
		.map((entry) => entry.essay);
}
