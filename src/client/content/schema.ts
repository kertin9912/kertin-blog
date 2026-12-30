import type { Locale } from '../lib/locale';

export type Localized<T> = Record<Locale, T>;

export const ESSAY_TOPICS = ['investment', 'ai', 'trump', 'valuation', 'oil', 'fed'] as const;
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
	gallery?: EssayGalleryImage[];
};

/** Archive metadata used on the homepage. Static article bodies are loaded on demand. */
export type EssayRecord = Omit<EssayMeta, 'tags'> & {
	tags: Localized<string[]>;
	readingMinutes: Localized<number>;
	content?: Localized<string>;
	/** True when this record is an active blog-native Studio article. */
	managed?: boolean;
};

/** Complete article data used by content tooling and tests. */
export type Essay = EssayRecord & {
	content: Localized<string>;
};
