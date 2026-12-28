import guidesJson from '../../../content/guides.json';
import guideStats from '../../../content/guide-stats.json';
import type { Locale } from '../lib/locale';

type Localized<T> = Record<Locale, T>;

export type Guide = {
	slug: string;
	order: number;
	title: Localized<string>;
	summary: Localized<string>;
	readingMinutes: Localized<number>;
};

const stats = guideStats as Record<string, Record<Locale, number>>;
const metadata = guidesJson as Array<Omit<Guide, 'readingMinutes'>>;

export const guides: Guide[] = [...metadata]
	.sort((left, right) => left.order - right.order)
	.map((guide) => ({ ...guide, readingMinutes: stats[guide.slug] }));

export function findGuide(slug: string, source: Guide[] = guides) {
	return source.find((guide) => guide.slug === slug);
}
