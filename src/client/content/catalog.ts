import essaysJson from '../../../content/essays.json';
import readingStats from '../../../content/essay-stats.json';
import type { Locale } from '../lib/locale';
import { ESSAY_TOPICS, type EssayMeta, type EssayRecord, type EssayTopic } from './schema';

export { ESSAY_TOPICS };
export type { Essay, EssayGalleryImage, EssayMeta, EssayRecord, EssayTopic, EssayVerdict, Localized } from './schema';

const stats = readingStats as Record<string, Record<Locale, number>>;
const metadata = essaysJson as EssayMeta[];

/** Homepage and navigation data. It intentionally contains no article bodies. */
export const essays: EssayRecord[] = [...metadata]
	.sort((left, right) => left.order - right.order)
	.map((essay) => ({
		...essay,
		readingMinutes: stats[essay.slug],
	}));

export function mergeEssayLists(remote: EssayRecord[] = []): EssayRecord[] {
	const merged = new Map<string, EssayRecord>();
	for (const essay of essays) merged.set(essay.slug, essay);
	for (const essay of remote) {
		const existing = merged.get(essay.slug);
		if (!existing || essay.managed) merged.set(essay.slug, essay);
	}
	return [...merged.values()].sort((left, right) => left.date.localeCompare(right.date) || left.order - right.order);
}

export function findEssay(slug: string, source: EssayRecord[] = essays) {
	return source.find((essay) => essay.slug === slug);
}

export function essayNeighbours(essay: EssayRecord, source: EssayRecord[] = essays) {
	const ordered = [...source].sort((left, right) => left.date.localeCompare(right.date) || left.order - right.order);
	const index = ordered.findIndex((entry) => entry.slug === essay.slug);
	return {
		previous: index > 0 ? ordered[index - 1] : null,
		next: index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : null,
		index,
	};
}
