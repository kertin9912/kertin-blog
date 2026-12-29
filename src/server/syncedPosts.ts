import essayMeta from '../../content/essays.json';
import { readingMinutes } from '../shared/reading';

export const SYNC_LOCALES = ['en', 'zh', 'fr'] as const;
export type SyncLocale = (typeof SYNC_LOCALES)[number];
export const SYNC_TOPICS = ['investment', 'ai'] as const;
export type SyncTopic = (typeof SYNC_TOPICS)[number];

type Localized<T> = Record<SyncLocale, T>;

export type SyncedGalleryImage = { url: string; alt: Localized<string> };

export type SyncedPostDto = {
	slug: string;
	date: string;
	order: number;
	topics: SyncTopic[];
	title: Localized<string>;
	summary: Localized<string>;
	tags: Localized<string[]>;
	content: Localized<string>;
	readingMinutes: Localized<number>;
	gallery: SyncedGalleryImage[];
};

export type SyncImageInput = {
	fileName: string;
	contentType: string;
	dataBase64: string;
};

export type SyncPostInput = {
	sourcePostId: string;
	sourceOccurredAt: string;
	sourceUpdatedAt: string;
	topic: SyncTopic;
	localized: {
		title: Localized<string>;
		summary: Localized<string>;
		tags: Localized<string[]>;
		content: Localized<string>;
	};
	images: SyncImageInput[];
};

export type SyncedPostRow = {
	source_post_id: string;
	slug: string;
	date: string;
	topic: string;
	payload: string;
	source_occurred_at: string;
	source_updated_at: string | null;
	published_at: string;
	updated_at: string;
};

type StoredGalleryImage = {
	key: string;
	fileName: string;
	contentType: string;
	byteSize: number;
	alt: Localized<string>;
};

type StoredPayload = {
	title: Localized<string>;
	summary: Localized<string>;
	tags: Localized<string[]>;
	content: Localized<string>;
	images: StoredGalleryImage[];
};

type PreparedImage = StoredGalleryImage & { bytes: Uint8Array; extension: string };

const TITLE_LIMIT = 160;
const SUMMARY_LIMIT = 700;
const CONTENT_LIMIT = 80_000;
const TAG_LIMIT = 8;
const MAX_IMAGE_COUNT = 20;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_IMAGE_TOTAL_BYTES = 30 * 1024 * 1024;
const MAX_REQUEST_BYTES = 45 * 1024 * 1024;
const staticSlugs = new Set((essayMeta as Array<{ slug: string }>).map((essay) => essay.slug));

const IMAGE_TYPES: Record<string, { contentType: string; extension: string }> = {
	'image/jpeg': { contentType: 'image/jpeg', extension: 'jpg' },
	'image/png': { contentType: 'image/png', extension: 'png' },
	'image/webp': { contentType: 'image/webp', extension: 'webp' },
	'image/gif': { contentType: 'image/gif', extension: 'gif' },
};

const SHANGHAI_DATE = new Intl.DateTimeFormat('en-CA', {
	timeZone: 'Asia/Shanghai',
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
});

export class SyncedPostError extends Error {
	constructor(readonly status: 400 | 401 | 404 | 409 | 413 | 500 | 502, message: string) {
		super(message);
		this.name = 'SyncedPostError';
	}
}

function record(value: unknown, name: string): Record<string, unknown> {
	if (!value || typeof value !== 'object' || Array.isArray(value)) throw new SyncedPostError(400, `${name} is required.`);
	return value as Record<string, unknown>;
}

function text(value: unknown, name: string, maxLength: number, { allowEmpty = false } = {}) {
	if (typeof value !== 'string') throw new SyncedPostError(400, `${name} must be text.`);
	const normalized = value.trim();
	if (!allowEmpty && !normalized) throw new SyncedPostError(400, `${name} is required.`);
	if (normalized.length > maxLength) throw new SyncedPostError(400, `${name} is too long.`);
	return normalized;
}

function localizedMap<T>(value: unknown, name: string, read: (entry: unknown, label: string) => T): Localized<T> {
	const source = record(value, name);
	return Object.fromEntries(SYNC_LOCALES.map((locale) => [locale, read(source[locale], `${name}.${locale}`)])) as Localized<T>;
}

function pickLocalized<T>(value: Record<string, T>): Localized<T> {
	return { en: value.en, zh: value.zh, fr: value.fr };
}

function tagList(value: unknown, name: string) {
	if (!Array.isArray(value)) throw new SyncedPostError(400, `${name} must be a list.`);
	const tags = value.map((tag, index) => text(tag, `${name}[${index}]`, 60)).filter(Boolean);
	if (tags.length === 0) throw new SyncedPostError(400, `${name} needs at least one tag.`);
	if (tags.length > TAG_LIMIT) throw new SyncedPostError(400, `${name} has too many tags.`);
	return [...new Set(tags)];
}

export function parseSyncPost(body: unknown): SyncPostInput {
	const source = record(body, 'request body');
	const sourcePostId = text(source.sourcePostId, 'sourcePostId', 100);
	if (!/^[A-Za-z0-9_-]+$/u.test(sourcePostId)) throw new SyncedPostError(400, 'sourcePostId has an invalid format.');
	const sourceOccurredAt = text(source.sourceOccurredAt, 'sourceOccurredAt', 64);
	const sourceUpdatedAt = text(source.sourceUpdatedAt, 'sourceUpdatedAt', 64);
	if (!Number.isFinite(Date.parse(sourceOccurredAt)) || !Number.isFinite(Date.parse(sourceUpdatedAt))) {
		throw new SyncedPostError(400, 'sourceOccurredAt and sourceUpdatedAt must be ISO dates.');
	}
	const topic = source.topic;
	if (typeof topic !== 'string' || !(SYNC_TOPICS as readonly string[]).includes(topic)) {
		throw new SyncedPostError(400, 'topic must be investment or ai.');
	}
	const localizedSource = record(source.localized, 'localized');
	const localized = {
		title: localizedMap(localizedSource.title, 'localized.title', (entry, label) => text(entry, label, TITLE_LIMIT)),
		summary: localizedMap(localizedSource.summary, 'localized.summary', (entry, label) => text(entry, label, SUMMARY_LIMIT)),
		tags: localizedMap(localizedSource.tags, 'localized.tags', tagList),
		content: localizedMap(localizedSource.content, 'localized.content', (entry, label) => {
			if (typeof entry !== 'string') throw new SyncedPostError(400, `${label} must be text.`);
			if (!entry.trim()) throw new SyncedPostError(400, `${label} is required.`);
			if (entry.length > CONTENT_LIMIT) throw new SyncedPostError(400, `${label} is too long.`);
			return entry;
		}),
	};
	const rawImages = source.images ?? [];
	if (!Array.isArray(rawImages)) throw new SyncedPostError(400, 'images must be a list.');
	if (rawImages.length > MAX_IMAGE_COUNT) throw new SyncedPostError(413, `Each synced post can include up to ${MAX_IMAGE_COUNT} images.`);
	const images = rawImages.map((raw, index): SyncImageInput => {
		const image = record(raw, `images[${index}]`);
		return {
			fileName: text(image.fileName ?? `image-${index + 1}`, `images[${index}].fileName`, 255),
			contentType: text(image.contentType, `images[${index}].contentType`, 100),
			dataBase64: text(image.dataBase64, `images[${index}].dataBase64`, MAX_REQUEST_BYTES),
		};
	});
	const totalBase64 = images.reduce((sum, image) => sum + image.dataBase64.length, 0);
	if (totalBase64 > MAX_REQUEST_BYTES) throw new SyncedPostError(413, 'This sync request is too large.');
	return { sourcePostId, sourceOccurredAt, sourceUpdatedAt, topic: topic as SyncTopic, localized, images };
}

export function slugify(value: string) {
	return value
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/gu, '')
		.replace(/['’]/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/gu, '-')
		.replace(/^-+|-+$/gu, '')
		.slice(0, 64);
}

export function blogDate(isoDate: string) {
	const parts = SHANGHAI_DATE.formatToParts(new Date(isoDate));
	const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
	return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

function ascii(bytes: Uint8Array, start: number, end: number) {
	return String.fromCharCode(...bytes.slice(start, end));
}

function sniffImageType(bytes: Uint8Array): string | null {
	if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
		&& bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png';
	if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
	if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return 'image/webp';
	if (bytes.length >= 6 && (ascii(bytes, 0, 6) === 'GIF87a' || ascii(bytes, 0, 6) === 'GIF89a')) return 'image/gif';
	return null;
}

function decodeImage(image: SyncImageInput, index: number): PreparedImage {
	const encoded = image.dataBase64.replace(/^data:[^;]+;base64,/u, '').replace(/\s+/gu, '');
	if (encoded.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 8) throw new SyncedPostError(413, `images[${index}] is larger than 8 MB.`);
	let bytes: Uint8Array;
	try {
		const binary = atob(encoded);
		bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
	} catch {
		throw new SyncedPostError(400, `images[${index}] is not valid base64.`);
	}
	if (bytes.byteLength > MAX_IMAGE_BYTES) throw new SyncedPostError(413, `images[${index}] is larger than 8 MB.`);
	const detected = sniffImageType(bytes);
	const type = detected ? IMAGE_TYPES[detected] : null;
	if (!type) throw new SyncedPostError(400, `images[${index}] must be a JPEG, PNG, WebP or GIF image.`);
	return {
		key: '',
		fileName: image.fileName.slice(0, 255),
		contentType: type.contentType,
		byteSize: bytes.byteLength,
		alt: { en: '', zh: '', fr: '' },
		bytes,
		extension: type.extension,
	};
}

function prepareImages(images: SyncImageInput[], title: Localized<string>): PreparedImage[] {
	let totalBytes = 0;
	const prepared = images.map((image, index) => {
		const decoded = decodeImage(image, index);
		totalBytes += decoded.byteSize;
		if (totalBytes > MAX_IMAGE_TOTAL_BYTES) throw new SyncedPostError(413, 'This post’s images total more than 30 MB.');
		const number = index + 1;
		decoded.alt = {
			en: `${title.en} — image ${number}`,
			zh: `${title.zh} — 第 ${number} 张图片`,
			fr: `${title.fr} — image ${number}`,
		};
		return decoded;
	});
	return prepared;
}

function mediaUrl(key: string) {
	return `/media/${key.split('/').map((part) => encodeURIComponent(part)).join('/')}`;
}

function toDto(row: SyncedPostRow, payload: StoredPayload): SyncedPostDto {
	const content = pickLocalized(payload.content);
	const gallery: SyncedGalleryImage[] = payload.images.map((image) => ({ url: mediaUrl(image.key), alt: pickLocalized(image.alt) }));
	return {
		slug: row.slug,
		date: row.date,
		order: 1_000_000 + (Number.isFinite(Date.parse(row.published_at)) ? Math.floor(Date.parse(row.published_at) / 1000) : 0),
		topics: [row.topic as SyncTopic],
		title: pickLocalized(payload.title),
		summary: pickLocalized(payload.summary),
		tags: pickLocalized(payload.tags),
		content,
		readingMinutes: Object.fromEntries(SYNC_LOCALES.map((locale) => [locale, readingMinutes(content[locale])])) as Localized<number>,
		gallery,
	};
}

function parseStoredPayload(value: string): StoredPayload | null {
	try {
		const parsed = JSON.parse(value) as StoredPayload;
		if (!parsed || !Array.isArray(parsed.images)) return null;
		return parsed;
	} catch {
		return null;
	}
}

export async function listSyncedPosts(db: D1Database): Promise<SyncedPostDto[]> {
	const result = await db.prepare('SELECT * FROM blog_synced_posts ORDER BY date DESC, published_at DESC').all<SyncedPostRow>();
	const posts: SyncedPostDto[] = [];
	for (const row of result.results) {
		const payload = parseStoredPayload(row.payload);
		if (!payload) {
			console.error(JSON.stringify({ event: 'synced_post_payload_invalid', slug: row.slug }));
			continue;
		}
		posts.push(toDto(row, payload));
	}
	return posts;
}

async function slugTaken(db: D1Database, slug: string) {
	return Boolean(await db.prepare('SELECT 1 AS found FROM blog_synced_posts WHERE slug = ?').bind(slug).first<{ found: number }>());
}

async function chooseSlug(db: D1Database, payload: StoredPayload, date: string) {
	const base = slugify(payload.title.en) || `rambling-${date.replaceAll('-', '')}`;
	let candidate = base;
	for (let suffix = 2; staticSlugs.has(candidate) || await slugTaken(db, candidate); suffix += 1) {
		if (suffix > 99) throw new SyncedPostError(409, 'Could not reserve a blog URL for this post.');
		candidate = `${base.slice(0, 60)}-${suffix}`;
	}
	return candidate;
}

export async function upsertSyncedPost(env: Pick<Env, 'DB' | 'MEDIA'>, input: SyncPostInput): Promise<{ post: SyncedPostDto; created: boolean }> {
	const existing = await env.DB.prepare('SELECT * FROM blog_synced_posts WHERE source_post_id = ?').bind(input.sourcePostId).first<SyncedPostRow>();
	const prepared = prepareImages(input.images, input.localized.title);
	const now = new Date().toISOString();
	const date = blogDate(input.sourceOccurredAt);
	const uploaded: PreparedImage[] = [];
	for (const [index, image] of prepared.entries()) {
		const key = `ramblings/${input.sourcePostId}/${crypto.randomUUID()}.${image.extension}`;
		try {
			await env.MEDIA.put(key, image.bytes, { httpMetadata: { contentType: image.contentType } });
		} catch (error) {
			await Promise.allSettled(uploaded.map((item) => env.MEDIA.delete(item.key)));
			console.error(JSON.stringify({ event: 'synced_post_media_upload_failed', sourcePostId: input.sourcePostId, index, error: String(error) }));
			throw new SyncedPostError(500, 'Could not store the synced images.');
		}
		image.key = key;
		uploaded.push(image);
	}

	const payload: StoredPayload = {
		title: input.localized.title,
		summary: input.localized.summary,
		tags: input.localized.tags,
		content: input.localized.content,
		images: prepared.map(({ key, fileName, contentType, byteSize, alt }) => ({ key, fileName, contentType, byteSize, alt })),
	};
	const serialized = JSON.stringify(payload);
	let slug: string;
	try {
		if (existing) {
			slug = existing.slug;
			await env.DB.prepare(`UPDATE blog_synced_posts
				SET date = ?, topic = ?, payload = ?, source_occurred_at = ?, source_updated_at = ?, updated_at = ?
				WHERE source_post_id = ?`)
				.bind(date, input.topic, serialized, input.sourceOccurredAt, input.sourceUpdatedAt, now, input.sourcePostId)
				.run();
		} else {
			slug = await chooseSlug(env.DB, payload, date);
			await env.DB.prepare(`INSERT INTO blog_synced_posts
				(source_post_id, slug, date, topic, payload, source_occurred_at, source_updated_at, published_at, updated_at)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
				.bind(input.sourcePostId, slug, date, input.topic, serialized, input.sourceOccurredAt, input.sourceUpdatedAt, now, now)
				.run();
		}
	} catch (error) {
		await Promise.allSettled(uploaded.map((item) => env.MEDIA.delete(item.key)));
		if (error instanceof SyncedPostError) throw error;
		throw new SyncedPostError(500, 'Could not save the synced post.');
	}

	if (existing) {
		const previous = parseStoredPayload(existing.payload);
		const previousKeys = previous?.images.map((image) => image.key) ?? [];
		const currentKeys = new Set(prepared.map((image) => image.key));
		await Promise.allSettled(previousKeys.filter((key) => !currentKeys.has(key)).map((key) => env.MEDIA.delete(key)));
	}

	const row: SyncedPostRow = existing
		? { ...existing, slug, date, topic: input.topic, payload: serialized, source_occurred_at: input.sourceOccurredAt, source_updated_at: input.sourceUpdatedAt, updated_at: now }
		: { source_post_id: input.sourcePostId, slug, date, topic: input.topic, payload: serialized, source_occurred_at: input.sourceOccurredAt, source_updated_at: input.sourceUpdatedAt, published_at: now, updated_at: now };
	return { post: toDto(row, payload), created: !existing };
}
