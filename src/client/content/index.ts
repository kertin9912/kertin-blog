import essaysJson from '../../../content/essays.json';
import { LOCALES, type Locale } from '../lib/locale';
import { readingMinutes } from '../lib/reading';

type Localized<T> = Record<Locale, T>;

export const ESSAY_TOPICS = ['investment', 'ai'] as const;
export type EssayTopic = (typeof ESSAY_TOPICS)[number];
export type EssayVerdict = 'correct' | 'wrong';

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

export function findEssay(slug: string) {
	return essays.find((essay) => essay.slug === slug);
}

export function essayNeighbours(essay: Essay) {
	const index = essays.findIndex((entry) => entry.slug === essay.slug);
	return {
		previous: index > 0 ? essays[index - 1] : null,
		next: index >= 0 && index < essays.length - 1 ? essays[index + 1] : null,
		index,
	};
}
