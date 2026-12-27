import essaysJson from '../../../content/essays.json';
import { LOCALES, type Locale } from '../lib/locale';
import { readingMinutes } from '../lib/reading';

type Localized<T> = Record<Locale, T>;

export const ESSAY_TOPICS = ['investment', 'ai'] as const;
export type EssayTopic = (typeof ESSAY_TOPICS)[number];
export type EssayVerdict = 'correct' | 'wrong';
export type EssayGalleryImage = { url: string; alt: Localized<string> };

export type EssayMeta = {
	slug: string;
	date: string;
	order: number;
	topics: EssayTopic[];
	title: Localized<string>;
	summary: Localized<string>;
	tags: Localized<string[]>;
	verdict?: EssayVerdict;
};

export type Essay = Omit<EssayMeta, 'tags'> & {
	tags: Localized<string[]>;
	content: Localized<string>;
	readingMinutes: Localized<number>;
	gallery?: EssayGalleryImage[];
};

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
	const seen = new Set<string>();
	return [...essays, ...remote]
		.filter((essay) => {
			if (seen.has(essay.slug)) return false;
			seen.add(essay.slug);
			return true;
		})
		.sort((left, right) => left.date.localeCompare(right.date) || left.order - right.order);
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
