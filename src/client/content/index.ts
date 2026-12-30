import essaysJson from '../../../content/essays.json';
import { LOCALES, type Locale } from '../lib/locale';
import { readingMinutes } from '../lib/reading';
import type { Essay, EssayMeta, Localized } from './schema';

export { ESSAY_TOPICS } from './schema';
export type { Essay, EssayGalleryImage, EssayMeta, EssayRecord, EssayTopic, EssayVerdict, Localized } from './schema';

const bodies = import.meta.glob('../../../content/essays/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

function bodyFor(slug: string, locale: Locale) {
	const match = Object.entries(bodies).find(([path]) => path.endsWith(`/${slug}.${locale}.md`));
	if (!match) throw new Error(`Missing ${locale} body for essay "${slug}".`);
	return match[1];
}

const metadata = essaysJson as EssayMeta[];

export const essays: Essay[] = [...metadata]
	.sort((left, right) => left.order - right.order)
	.map((essay) => {
		const content = Object.fromEntries(LOCALES.map((locale) => [locale, bodyFor(essay.slug, locale)])) as Localized<string>;
		return {
			...essay,
			content,
			readingMinutes: Object.fromEntries(LOCALES.map((locale) => [locale, readingMinutes(content[locale])])) as Localized<number>,
		};
	});

export function mergeEssayLists(remote: Essay[] = []): Essay[] {
	const merged = new Map<string, Essay>();
	for (const essay of essays) merged.set(essay.slug, essay);
	for (const essay of remote) {
		const existing = merged.get(essay.slug);
		if (!existing || essay.managed) merged.set(essay.slug, essay);
	}
	return [...merged.values()].sort((left, right) => left.date.localeCompare(right.date) || left.order - right.order);
}

export function findEssay(slug: string, source: Essay[] = essays) {
	return source.find((essay) => essay.slug === slug);
}

export function essayNeighbours(essay: Essay, source: Essay[] = essays) {
	const ordered = [...source].sort((left, right) => left.date.localeCompare(right.date) || left.order - right.order);
	const index = ordered.findIndex((entry) => entry.slug === essay.slug);
	return {
		previous: index > 0 ? ordered[index - 1] : null,
		next: index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : null,
		index,
	};
}
