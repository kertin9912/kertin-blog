import type { EssayGalleryImage, EssayTopic, EssayVerdict } from '../content/schema';

export type StudioFields = {
	title: string;
	summary: string;
	tags: string[];
	content: string;
};

export type StudioAdminArticle = {
	slug: string;
	date: string;
	order: number;
	topics: EssayTopic[];
	verdict?: EssayVerdict;
	gallery: EssayGalleryImage[];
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

export type StudioArticleWrite = StudioFields & {
	slug?: string;
	date: string;
	topics: EssayTopic[];
	verdict?: EssayVerdict;
};

export class StudioRequestError extends Error {
	constructor(readonly status: number, message: string) {
		super(message);
		this.name = 'StudioRequestError';
	}
}

async function studioRequest<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(path, {
		...init,
		credentials: 'same-origin',
		headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
	});
	const payload = await response.json().catch((): { error?: string } => ({})) as T & { error?: string };
	if (!response.ok) throw new StudioRequestError(response.status, payload.error ?? `请求失败（${response.status}）。`);
	return payload;
}

export async function hasStudioSession() {
	try {
		await studioRequest<{ authenticated: boolean }>('/api/studio/session');
		return true;
	} catch (error) {
		if (error instanceof StudioRequestError && error.status === 401) return false;
		throw error;
	}
}

export async function studioLogin(code: string) {
	return studioRequest<{ ok: true }>('/api/studio/login', { method: 'POST', body: JSON.stringify({ code }) });
}

export async function studioLogout() {
	return studioRequest<{ ok: true }>('/api/studio/logout', { method: 'POST' });
}

export async function listStudioArticles() {
	return (await studioRequest<{ articles: StudioAdminSummary[] }>('/api/studio/articles')).articles;
}

export async function getStudioArticle(slug: string) {
	return (await studioRequest<{ article: StudioAdminArticle }>(`/api/studio/articles/${encodeURIComponent(slug)}`)).article;
}

export async function createStudioArticle(input: StudioArticleWrite) {
	return (await studioRequest<{ article: StudioAdminArticle }>('/api/studio/articles', {
		method: 'POST',
		body: JSON.stringify(input),
		signal: AbortSignal.timeout(180_000),
	})).article;
}

export async function updateStudioArticle(slug: string, input: StudioArticleWrite) {
	return (await studioRequest<{ article: StudioAdminArticle }>(`/api/studio/articles/${encodeURIComponent(slug)}`, {
		method: 'PUT',
		body: JSON.stringify(input),
		signal: AbortSignal.timeout(180_000),
	})).article;
}
