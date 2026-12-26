import essaysJson from '../../../content/essays.json';
import seriesJson from '../../../content/series.json';
import type { Locale } from '../lib/locale';
import { readingMinutes } from '../lib/reading';

type Localized<T> = Record<Locale, T>;

export type EssayMeta = {
	slug: string;
	date: string;
	order: number;
	title: Localized<string>;
	summary: Localized<string>;
	tags: Localized<string[]>;
};

export type Essay = Omit<EssayMeta, 'tags'> & {
	tags: Localized<string[]>;
	content: Localized<string>;
	readingMinutes: Localized<number>;
};

export type Series = {
	id: string;
	number: string;
	title: Localized<string>;
	shortTitle: Localized<string>;
	period: Localized<string>;
	description: Localized<string>;
};

export const series = seriesJson as Series;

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
		const content = { zh: bodyFor(essay.slug, 'zh'), en: bodyFor(essay.slug, 'en') };
		return {
			...essay,
			content,
			readingMinutes: {
				zh: readingMinutes(content.zh),
				en: readingMinutes(content.en),
			},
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
