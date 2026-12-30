import { readingMinutes } from '../shared/reading';
import studioSeed from './studioSeed.json';
import {
	STUDIO_FIELDS,
	StudioTranslationError,
	changedTranslationFields,
	hashStudioFields,
	mergeStudioTranslation,
	translateStudioFields,
	type StudioFields,
	type StudioTargetLocale,
	type StudioTranslationPayload,
} from './studioTranslation';

export const STUDIO_TOPICS = ['investment', 'ai', 'trump', 'valuation', 'oil', 'fed'] as const;
export type StudioTopic = (typeof STUDIO_TOPICS)[number];
export type StudioVerdict = 'correct' | 'wrong';
export type StudioLocale = 'en' | 'zh' | 'fr';
export type StudioGalleryImage = { url: string; alt: { en: string; zh: string; fr: string } };
export type StudioInput = {
	title: string;
	summary: string;
	tags: string[];
	content: string;
	date: string;
	topics: StudioTopic[];
	verdict?: StudioVerdict;
};
export type StudioAdminArticle = {
	slug: string;
	date: string;
	order: number;
	topics: StudioTopic[];
	verdict?: StudioVerdict;
	gallery: StudioGalleryImage[];
	isPublished: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string | null;
	source: StudioFields;
	translations: { en: StudioFields | null; fr: StudioFields | null };
};
export type StudioAdminSummary = {
	slug: string;
	title: string;
	date: string;
	order: number;
	isPublished: boolean;
	updatedAt: string;
};
export type StudioPublicArticle = {
	slug: string;
	date: string;
	order: number;
	topics: StudioTopic[];
	title: Record<StudioLocale, string>;
	summary: Record<StudioLocale, string>;
	tags: Record<StudioLocale, string[]>;
	content: Record<StudioLocale, string>;
	readingMinutes: Record<StudioLocale, number>;
	gallery: StudioGalleryImage[];
	verdict?: StudioVerdict;
	managed: true;
};
export type StudioSearchEntries = Record<string, string>;

type StudioRow = {
	slug: string;
	date: string;
	sort_order: number;
	topics: string;
	verdict: string | null;
	gallery: string;
	source_title: string;
	source_summary: string;
	source_tags: string;
	source_content: string;
	source_hashes: string;
	en_payload: string | null;
	fr_payload: string | null;
	is_published: number;
	created_at: string;
	updated_at: string;
	published_at: string | null;
};

type StudioSeedEntry = {
	slug: string;
	date: string;
	order: number;
	topics: string[];
	verdict?: StudioVerdict;
	gallery?: StudioGalleryImage[];
	source: StudioFields;
	translations: { en: StudioFields; fr: StudioFields };
};

const seed = studioSeed as StudioSeedEntry[];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;
const CONTENT_LIMIT = 200_000;
const TITLE_LIMIT = 200;
const SUMMARY_LIMIT = 800;
const TAG_LIMIT = 60;
const MAX_TAGS = 8;

export class StudioArticleError extends Error {
	constructor(readonly status: 400 | 404 | 409 | 500 | 502 | 503 | 504, message: string) {
		super(message);
		this.name = 'StudioArticleError';
	}
}

function record(value: unknown, name: string) {
	if (!value || typeof value !== 'object' || Array.isArray(value)) throw new StudioArticleError(400, `${name} 格式不正确。`);
	return value as Record<string, unknown>;
}

function text(value: unknown, name: string, limit: number) {
	if (typeof value !== 'string') throw new StudioArticleError(400, `${name} 必须是文字。`);
	const normalized = value.trim();
	if (!normalized) throw new StudioArticleError(400, `${name} 不能为空。`);
	if (normalized.length > limit) throw new StudioArticleError(400, `${name} 太长了。`);
	return normalized;
}

function normalizeContent(value: unknown) {
	if (typeof value !== 'string') throw new StudioArticleError(400, '正文必须是 Markdown 文字。');
	const content = value.replace(/\r\n?/gu, '\n');
	if (!content.trim()) throw new StudioArticleError(400, '正文不能为空。');
	if (content.length > CONTENT_LIMIT) throw new StudioArticleError(400, `正文超过 ${CONTENT_LIMIT.toLocaleString('en-US')} 个字符。`);
	return content;
}

function normalizeTags(value: unknown) {
	if (!Array.isArray(value)) throw new StudioArticleError(400, '标签必须是列表。');
	const tags = [...new Set(value
		.filter((tag): tag is string => typeof tag === 'string')
		.map((tag) => tag.trim().slice(0, TAG_LIMIT))
		.filter(Boolean))]
		.slice(0, MAX_TAGS);
	if (tags.length === 0) throw new StudioArticleError(400, '至少需要一个标签。');
	return tags;
}

function parseTopics(value: unknown) {
	if (!Array.isArray(value)) throw new StudioArticleError(400, '专题格式不正确。');
	const topics = [...new Set(value.filter((topic): topic is StudioTopic => typeof topic === 'string' && (STUDIO_TOPICS as readonly string[]).includes(topic)))];
	if (topics.length === 0) throw new StudioArticleError(400, '至少选择一个专题。');
	return topics;
}

function parseVerdict(value: unknown) {
	if (value === undefined || value === null || value === '') return undefined;
	if (value !== 'correct' && value !== 'wrong') throw new StudioArticleError(400, 'Verdict 格式不正确。');
	return value;
}

function normalizeDate(value: unknown) {
	if (typeof value !== 'string' || !DATE_PATTERN.test(value)) throw new StudioArticleError(400, '日期必须使用 YYYY-MM-DD。');
	const parsed = Date.parse(`${value}T00:00:00Z`);
	if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== value) throw new StudioArticleError(400, '日期无效。');
	return value;
}

export function normalizeStudioSlug(value: unknown) {
	if (typeof value !== 'string') throw new StudioArticleError(400, 'slug 必须是文字。');
	const slug = value.trim().toLowerCase();
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug) || slug.length > 96) {
		throw new StudioArticleError(400, 'slug 只能包含小写字母、数字和连字符，最长 96 个字符。');
	}
	return slug;
}

export function parseStudioInput(body: unknown): StudioInput {
	const value = record(body, '文章');
	const date = normalizeDate(value.date);
	const topics = parseTopics(value.topics);
	const verdict = parseVerdict(value.verdict);
	return {
		title: text(value.title, '标题', TITLE_LIMIT),
		summary: text(value.summary, '摘要', SUMMARY_LIMIT),
		tags: normalizeTags(value.tags),
		content: normalizeContent(value.content),
		date,
		topics,
		...(verdict ? { verdict } : {}),
	};
}

function parseJsonColumn<T>(value: string | null, fallback: T): T {
	if (!value) return fallback;
	try {
		return JSON.parse(value) as T;
	} catch {
		return fallback;
	}
}

function parseSource(row: Pick<StudioRow, 'source_title' | 'source_summary' | 'source_tags' | 'source_content'>): StudioFields {
	return {
		title: row.source_title,
		summary: row.source_summary,
		tags: parseJsonColumn<string[]>(row.source_tags, []),
		content: row.source_content,
	};
}

function validTranslationFields(value: unknown): value is StudioFields {
	if (!value || typeof value !== 'object') return false;
	const fields = value as Partial<StudioFields>;
	return typeof fields.title === 'string' && typeof fields.summary === 'string'
		&& Array.isArray(fields.tags) && fields.tags.every((tag) => typeof tag === 'string')
		&& typeof fields.content === 'string';
}

function parseTranslation(value: string | null): StudioTranslationPayload | null {
	if (!value) return null;
	try {
		const parsed = JSON.parse(value) as Partial<StudioTranslationPayload>;
		if (!validTranslationFields(parsed)) return null;
		const fieldHashes = (parsed as unknown as Record<string, unknown>).fieldHashes;
		if (!fieldHashes || typeof fieldHashes !== 'object' || Array.isArray(fieldHashes)) return null;
		if (!STUDIO_FIELDS.every((field) => typeof (fieldHashes as Record<string, unknown>)[field] === 'string')) return null;
		return parsed as StudioTranslationPayload;
	} catch {
		return null;
	}
}

function parseGallery(value: string | null): StudioGalleryImage[] {
	const gallery = parseJsonColumn<unknown>(value, []);
	if (!Array.isArray(gallery)) return [];
	return gallery.filter((item): item is StudioGalleryImage => Boolean(item)
		&& typeof item === 'object'
		&& typeof (item as StudioGalleryImage).url === 'string'
		&& Boolean((item as StudioGalleryImage).alt)
		&& typeof (item as StudioGalleryImage).alt.zh === 'string'
		&& typeof (item as StudioGalleryImage).alt.en === 'string'
		&& typeof (item as StudioGalleryImage).alt.fr === 'string');
}

function adminArticle(row: StudioRow): StudioAdminArticle {
	const en = parseTranslation(row.en_payload);
	const fr = parseTranslation(row.fr_payload);
	return {
		slug: row.slug,
		date: row.date,
		order: row.sort_order,
		topics: parseJsonColumn<StudioTopic[]>(row.topics, []),
		...(row.verdict ? { verdict: row.verdict as StudioVerdict } : {}),
		gallery: parseGallery(row.gallery),
		isPublished: row.is_published === 1,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
		publishedAt: row.published_at,
		source: parseSource(row),
		translations: { en: en ? { title: en.title, summary: en.summary, tags: en.tags, content: en.content } : null, fr: fr ? { title: fr.title, summary: fr.summary, tags: fr.tags, content: fr.content } : null },
	};
}

function publicArticle(row: StudioRow): StudioPublicArticle | null {
	const source = parseSource(row);
	const en = parseTranslation(row.en_payload);
	const fr = parseTranslation(row.fr_payload);
	if (!en || !fr) {
		console.error(JSON.stringify({ event: 'studio_article_translation_missing', slug: row.slug }));
		return null;
	}
	const title = { zh: source.title, en: en.title, fr: fr.title };
	const summary = { zh: source.summary, en: en.summary, fr: fr.summary };
	const tags = { zh: source.tags, en: en.tags, fr: fr.tags };
	const content = { zh: source.content, en: en.content, fr: fr.content };
	return {
		slug: row.slug,
		date: row.date,
		order: row.sort_order,
		topics: parseJsonColumn<StudioTopic[]>(row.topics, []),
		title,
		summary,
		tags,
		content,
		readingMinutes: {
			zh: readingMinutes(content.zh),
			en: readingMinutes(content.en),
			fr: readingMinutes(content.fr),
		},
		gallery: parseGallery(row.gallery),
		...(row.verdict ? { verdict: row.verdict as StudioVerdict } : {}),
		managed: true,
	};
}

async function nextSortOrder(db: D1Database) {
	const row = await db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM blog_studio_articles').first<{ max_order: number }>();
	return (row?.max_order ?? 0) + 1;
}

async function studioRow(db: D1Database, slug: string) {
	return db.prepare('SELECT * FROM blog_studio_articles WHERE slug = ?').bind(slug).first<StudioRow>();
}

export async function ensureStudioSeed(db: D1Database) {
	const count = await db.prepare('SELECT COUNT(*) AS count FROM blog_studio_articles').first<{ count: number }>();
	if ((count?.count ?? 0) > 0) return;
	const now = new Date().toISOString();
	const statements = [];
	for (const entry of seed) {
		const source: StudioFields = {
			title: entry.source.title.trim(),
			summary: entry.source.summary.trim(),
			tags: entry.source.tags.map((tag) => tag.trim()).filter(Boolean),
			content: entry.source.content.replace(/\r\n?/gu, '\n'),
		};
		const hashes = await hashStudioFields(source);
		const enPayload = { ...entry.translations.en, fieldHashes: hashes } satisfies StudioTranslationPayload;
		const frPayload = { ...entry.translations.fr, fieldHashes: hashes } satisfies StudioTranslationPayload;
		statements.push(db.prepare(`INSERT OR IGNORE INTO blog_studio_articles
			(slug, date, sort_order, topics, verdict, gallery, source_title, source_summary, source_tags, source_content, source_hashes, en_payload, fr_payload, is_published, created_at, updated_at, published_at)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, NULL)`)
			.bind(
				entry.slug,
				entry.date,
				entry.order,
				JSON.stringify(entry.topics),
				entry.verdict ?? null,
				JSON.stringify(entry.gallery ?? []),
				source.title,
				source.summary,
				JSON.stringify(source.tags),
				source.content,
				JSON.stringify(hashes),
				JSON.stringify(enPayload),
				JSON.stringify(frPayload),
				now,
				now,
			));
	}
	await db.batch(statements);
}

export async function listStudioArticles(db: D1Database): Promise<StudioAdminSummary[]> {
	await ensureStudioSeed(db);
	const rows = await db.prepare(`SELECT slug, source_title, date, sort_order, is_published, updated_at
		FROM blog_studio_articles ORDER BY date DESC, sort_order DESC`).all<Pick<StudioRow, 'slug' | 'source_title' | 'date' | 'sort_order' | 'is_published' | 'updated_at'>>();
	return rows.results.map((row) => ({
		slug: row.slug,
		title: row.source_title,
		date: row.date,
		order: row.sort_order,
		isPublished: row.is_published === 1,
		updatedAt: row.updated_at,
	}));
}

export async function getStudioArticle(db: D1Database, slug: string): Promise<StudioAdminArticle | null> {
	const row = await studioRow(db, slug);
	return row ? adminArticle(row) : null;
}

async function translateExistingOrNew(
	env: Pick<Env, 'DEEPSEEK_API_KEY'>,
	source: StudioFields,
	sourceHashes: Record<keyof StudioFields, string>,
	existing: StudioTranslationPayload | null,
	target: StudioTargetLocale,
) {
	const fields = changedTranslationFields(existing, sourceHashes);
	if (fields.length === 0) return existing!;
	const translated = await translateStudioFields(env, source, target, fields);
	return mergeStudioTranslation(existing, sourceHashes, translated);
}

async function saveStudioArticle(
	env: Pick<Env, 'DB' | 'DEEPSEEK_API_KEY'>,
	slug: string,
	input: StudioInput,
	existing: StudioRow | null,
): Promise<StudioAdminArticle> {
	const source: StudioFields = {
		title: input.title.trim(),
		summary: input.summary.trim(),
		tags: [...input.tags],
		content: input.content.replace(/\r\n?/gu, '\n'),
	};
	const sourceHashes = await hashStudioFields(source);
	const existingEn = existing ? parseTranslation(existing.en_payload) : null;
	const existingFr = existing ? parseTranslation(existing.fr_payload) : null;
	let en: StudioTranslationPayload;
	let fr: StudioTranslationPayload;
	try {
		[en, fr] = await Promise.all([
			translateExistingOrNew(env, source, sourceHashes, existingEn, 'en'),
			translateExistingOrNew(env, source, sourceHashes, existingFr, 'fr'),
		]);
	} catch (error) {
		if (error instanceof StudioTranslationError) throw new StudioArticleError(error.status, error.message);
		throw error;
	}

	const now = new Date().toISOString();
	const order = existing?.sort_order ?? await nextSortOrder(env.DB);
	const publishedAt = existing?.is_published === 1 ? existing.published_at ?? now : now;
	const gallery = existing?.gallery ?? '[]';
	const encodedEn = JSON.stringify({ ...en, fieldHashes: sourceHashes });
	const encodedFr = JSON.stringify({ ...fr, fieldHashes: sourceHashes });
	const values = [
		input.date,
		order,
		JSON.stringify(input.topics),
		input.verdict ?? null,
		gallery,
		source.title,
		source.summary,
		JSON.stringify(source.tags),
		source.content,
		JSON.stringify(sourceHashes),
		encodedEn,
		encodedFr,
		1,
		now,
		publishedAt,
	];
	try {
		if (existing) {
			await env.DB.prepare(`UPDATE blog_studio_articles
				SET date = ?, sort_order = ?, topics = ?, verdict = ?, gallery = ?, source_title = ?, source_summary = ?,
					source_tags = ?, source_content = ?, source_hashes = ?, en_payload = ?, fr_payload = ?,
					is_published = ?, updated_at = ?, published_at = ?
				WHERE slug = ?`)
				.bind(...values, slug)
				.run();
		} else {
			await env.DB.prepare(`INSERT INTO blog_studio_articles
				(slug, date, sort_order, topics, verdict, gallery, source_title, source_summary, source_tags, source_content, source_hashes, en_payload, fr_payload, is_published, created_at, updated_at, published_at)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
				.bind(slug, input.date, order, JSON.stringify(input.topics), input.verdict ?? null, gallery, source.title, source.summary, JSON.stringify(source.tags), source.content, JSON.stringify(sourceHashes), encodedEn, encodedFr, 1, now, now, publishedAt)
				.run();
		}
	} catch (error) {
		console.error(JSON.stringify({ event: 'studio_article_save_failed', slug, error: String(error) }));
		throw new StudioArticleError(500, '文章保存失败，请稍后重试。');
	}
	const saved = await studioRow(env.DB, slug);
	if (!saved) throw new StudioArticleError(500, '文章保存后无法读取，请重试。');
	return adminArticle(saved);
}

export async function createStudioArticle(env: Pick<Env, 'DB' | 'DEEPSEEK_API_KEY'>, slugValue: string, input: StudioInput) {
	const slug = normalizeStudioSlug(slugValue);
	const duplicate = await studioRow(env.DB, slug);
	if (duplicate) throw new StudioArticleError(409, '这个 slug 已经被占用了，请换一个。');
	return saveStudioArticle(env, slug, input, null);
}

export async function updateStudioArticle(env: Pick<Env, 'DB' | 'DEEPSEEK_API_KEY'>, slugValue: string, input: StudioInput) {
	await ensureStudioSeed(env.DB);
	const slug = normalizeStudioSlug(slugValue);
	const existing = await studioRow(env.DB, slug);
	if (!existing) throw new StudioArticleError(404, '找不到这篇文章。');
	return saveStudioArticle(env, slug, input, existing);
}

export async function listPublishedStudioArticles(db: D1Database): Promise<StudioPublicArticle[]> {
	const rows = await db.prepare('SELECT * FROM blog_studio_articles WHERE is_published = 1 ORDER BY date DESC, sort_order DESC').all<StudioRow>();
	return rows.results.flatMap((row) => {
		const article = publicArticle(row);
		return article ? [article] : [];
	});
}

export async function listPublishedStudioSummaries(db: D1Database): Promise<Array<Omit<StudioPublicArticle, 'content'>>> {
	return (await listPublishedStudioArticles(db)).map(({ content: _content, ...summary }) => summary);
}

export async function getPublishedStudioArticle(db: D1Database, slug: string): Promise<StudioPublicArticle | null> {
	const row = await studioRow(db, slug);
	if (!row || row.is_published !== 1) return null;
	return publicArticle(row);
}

export async function studioSearchEntries(db: D1Database, locale: StudioLocale): Promise<StudioSearchEntries> {
	const articles = await listPublishedStudioArticles(db);
	return Object.fromEntries(articles.map((article) => [article.slug, article.content[locale]]));
}
