export const STUDIO_FIELDS = ['title', 'summary', 'tags', 'content'] as const;
export type StudioField = (typeof STUDIO_FIELDS)[number];
export type StudioTargetLocale = 'en' | 'fr';
export type StudioFields = {
	title: string;
	summary: string;
	tags: string[];
	content: string;
};
export type StudioFieldHashes = Record<StudioField, string>;
export type StudioTranslationPayload = StudioFields & { fieldHashes: StudioFieldHashes };

const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';
const REQUEST_TIMEOUT_MS = 90_000;
const TITLE_LIMIT = 200;
const SUMMARY_LIMIT = 800;
const TAG_LIMIT = 60;
const MAX_TAGS = 8;
const encoder = new TextEncoder();
const TARGET_NAMES: Record<StudioTargetLocale, string> = { en: 'English', fr: 'French' };

export class StudioTranslationError extends Error {
	constructor(readonly status: 502 | 503 | 504, message: string) {
		super(message);
		this.name = 'StudioTranslationError';
	}
}

async function sha256Hex(value: string) {
	const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
	return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function hashStudioFields(fields: StudioFields): Promise<StudioFieldHashes> {
	return {
		title: await sha256Hex(fields.title),
		summary: await sha256Hex(fields.summary),
		tags: await sha256Hex(JSON.stringify(fields.tags)),
		content: await sha256Hex(fields.content),
	};
}

function hasField(payload: StudioFields, field: StudioField) {
	const value = payload[field];
	return field === 'tags' ? Array.isArray(value) && value.length > 0 : typeof value === 'string' && value.trim().length > 0;
}

export function changedTranslationFields(existing: StudioTranslationPayload | null, sourceHashes: StudioFieldHashes): StudioField[] {
	if (!existing) return [...STUDIO_FIELDS];
	return STUDIO_FIELDS.filter((field) => existing.fieldHashes[field] !== sourceHashes[field] || !hasField(existing, field));
}

export function mergeStudioTranslation(
	existing: StudioTranslationPayload | null,
	sourceHashes: StudioFieldHashes,
	translated: Partial<StudioFields>,
): StudioTranslationPayload {
	const dirty = new Set(changedTranslationFields(existing, sourceHashes));
	const next = {} as StudioTranslationPayload;
	for (const field of STUDIO_FIELDS) {
		if (dirty.has(field)) {
			const value = translated[field];
			if (value === undefined) throw new StudioTranslationError(502, 'DeepSeek 返回的译文不完整，请重试。');
			if (field === 'tags') next.tags = [...(value as string[])];
			else (next as Record<StudioField, unknown>)[field] = value;
		} else if (existing) {
			if (field === 'tags') next.tags = [...existing.tags];
			else (next as Record<StudioField, unknown>)[field] = existing[field];
		}
	}
	next.fieldHashes = { ...sourceHashes };
	return next;
}

function cleanJsonText(value: string) {
	return value.trim().replace(/^```(?:json)?\s*/iu, '').replace(/\s*```$/u, '').trim();
}

function parseModelJson(value: unknown) {
	if (typeof value !== 'string') throw new StudioTranslationError(502, 'DeepSeek 返回了空译文，请重试。');
	try {
		const parsed: unknown = JSON.parse(cleanJsonText(value));
		if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
		return parsed as Record<string, unknown>;
	} catch {
		throw new StudioTranslationError(502, 'DeepSeek 返回了无法解析的译文，请重试。');
	}
}

function deepSeekMessage(status: number) {
	if (status === 401 || status === 403) return 'DeepSeek 拒绝了 API 凭据，请检查 DEEPSEEK_API_KEY。';
	if (status === 402) return 'DeepSeek 账户余额不足，暂时无法翻译。';
	if (status === 429) return 'DeepSeek 请求过于频繁，请稍后重试。';
	return 'DeepSeek 暂时无法完成翻译，请稍后重试。';
}

async function requestDeepSeekJson(env: Pick<Env, 'DEEPSEEK_API_KEY'>, prompt: string) {
	const apiKey = typeof env.DEEPSEEK_API_KEY === 'string' ? env.DEEPSEEK_API_KEY.trim() : '';
	if (!apiKey) throw new StudioTranslationError(503, '翻译功能尚未配置，请先设置 DEEPSEEK_API_KEY。');
	let lastError: unknown;
	for (let attempt = 0; attempt < 2; attempt += 1) {
		try {
			const response = await fetch(DEEPSEEK_URL, {
				method: 'POST',
				headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
				body: JSON.stringify({
					model: 'deepseek-chat',
					messages: [
						{ role: 'system', content: 'You are a careful literary translator and editor for a multilingual personal blog. Follow the requested JSON schema exactly. Never invent facts.' },
						{ role: 'user', content: prompt },
					],
					response_format: { type: 'json_object' },
					temperature: 0.2,
					max_tokens: 8000,
					stream: false,
				}),
				signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
			});
			if (!response.ok) {
				const error = new StudioTranslationError(502, deepSeekMessage(response.status));
				if ((response.status === 429 || response.status >= 500) && attempt === 0) {
					lastError = error;
					await new Promise((resolve) => setTimeout(resolve, 650));
					continue;
				}
				throw error;
			}
			const payload = await response.json() as { choices?: Array<{ message?: { content?: unknown }; finish_reason?: string }> };
			const choice = payload.choices?.[0];
			if (!choice || choice.finish_reason === 'length') throw new StudioTranslationError(502, 'DeepSeek 返回的译文不完整，请重试。');
			return parseModelJson(choice.message?.content);
		} catch (error) {
			lastError = error;
			if (error instanceof StudioTranslationError) throw error;
			if (attempt === 0) {
				await new Promise((resolve) => setTimeout(resolve, 650));
				continue;
			}
		}
	}
	if (lastError instanceof Error && (lastError.name === 'TimeoutError' || lastError.name === 'AbortError')) {
		throw new StudioTranslationError(504, 'DeepSeek 翻译超时，请稍后重试。');
	}
	throw new StudioTranslationError(502, lastError instanceof Error ? lastError.message : 'DeepSeek 暂时无法完成翻译，请稍后重试。');
}

function readTranslatedContent(value: unknown) {
	if (typeof value !== 'string') throw new StudioTranslationError(502, 'DeepSeek 返回的正文译文不完整，请重试。');
	const content = value.replace(/^#\s+[^\n]*\r?\n+/u, '').trim();
	if (!content) throw new StudioTranslationError(502, 'DeepSeek 返回的正文译文为空，请重试。');
	return content;
}

function readTranslatedText(value: unknown, limit: number) {
	if (typeof value !== 'string') throw new StudioTranslationError(502, 'DeepSeek 返回的标题或摘要译文不完整，请重试。');
	const text = value.trim();
	if (!text) throw new StudioTranslationError(502, 'DeepSeek 返回的标题或摘要译文为空，请重试。');
	return text.slice(0, limit);
}

function readTranslatedTags(value: unknown) {
	if (!Array.isArray(value)) throw new StudioTranslationError(502, 'DeepSeek 返回的标签译文不完整，请重试。');
	const tags = [...new Set(value
		.filter((tag): tag is string => typeof tag === 'string')
		.map((tag) => tag.trim().slice(0, TAG_LIMIT))
		.filter(Boolean))]
		.slice(0, MAX_TAGS);
	if (tags.length === 0) throw new StudioTranslationError(502, 'DeepSeek 返回的标签译文为空，请重试。');
	return tags;
}

function translationPrompt(source: StudioFields, target: StudioTargetLocale, fields: StudioField[]) {
	const context: Record<string, unknown> = {
		title: source.title,
		summary: source.summary,
		tags: source.tags,
	};
	if (fields.includes('content')) context.content = source.content;
	return [
		`Translate the requested fields of a blog article from Simplified Chinese into ${TARGET_NAMES[target]}. Translate completely and faithfully. Preserve the author’s voice, hedging, stance, first-person perspective, facts, numbers, dates, names and meaning. Do not summarize, add or remove claims, add commentary, add a disclaimer or assign a verdict.`,
		'Preserve Markdown structure exactly: headings, paragraphs, emphasis, lists, tables, blockquotes, links, image syntax and HTML. Translate prose inside link text, image alt text and captions, but never translate URLs, image paths, code, inline code, code fences, math expressions ($...$ and $$...$$), or $TICKER tokens. Do not wrap content in a code fence and do not add a top-level # heading.',
		`Return only a JSON object. Include exactly the requested keys: ${fields.join(', ')}.`,
		'For title and summary, return plain text without Markdown. For tags, return a JSON array of concise, natural target-language tags; preserve tickers and acronyms. For content, return the complete translated Markdown body.',
		`<article_source>\n${JSON.stringify(context)}\n</article_source>`,
	].join('\n\n');
}

export async function translateStudioFields(
	env: Pick<Env, 'DEEPSEEK_API_KEY'>,
	source: StudioFields,
	target: StudioTargetLocale,
	fields: StudioField[],
): Promise<Partial<StudioFields>> {
	if (fields.length === 0) return {};
	const raw = await requestDeepSeekJson(env, translationPrompt(source, target, fields));
	const translated: Partial<StudioFields> = {};
	for (const field of fields) {
		if (field === 'title') translated.title = readTranslatedText(raw.title, TITLE_LIMIT);
		if (field === 'summary') translated.summary = readTranslatedText(raw.summary, SUMMARY_LIMIT);
		if (field === 'tags') translated.tags = readTranslatedTags(raw.tags);
		if (field === 'content') translated.content = readTranslatedContent(raw.content);
	}
	return translated;
}
