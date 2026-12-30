import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/server/index';
import {
	StudioArticleError,
	createStudioArticle,
	ensureStudioSeed,
	getPublishedStudioArticle,
	getStudioArticle,
	listPublishedStudioSummaries,
	parseStudioInput,
	studioSearchEntries,
	updateStudioArticle,
} from '../src/server/studio';
import {
	authenticatedStudio,
	claimStudioTotpCounter,
	createStudioSession,
	generateStudioTotpCode,
	matchingStudioTotpCounter,
} from '../src/server/studioAuth';
import {
	changedTranslationFields,
	hashStudioFields,
	mergeStudioTranslation,
	translateStudioFields,
	type StudioTranslationPayload,
} from '../src/server/studioTranslation';

const TOTP_SECRET = 'JBSWY3DPEHPK3PXP';
const migrations = ['0001_synced_ramblings.sql', '0002_finance_media.sql', '0003_blog_studio.sql']
	.map((file) => readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));

function studioDatabase() {
	const sqlite = new DatabaseSync(':memory:');
	for (const migration of migrations) sqlite.exec(migration);
	const prepare = (query: string) => {
		let args: unknown[] = [];
		const native = sqlite.prepare(query);
		const statement = {
			bind(...values: unknown[]) {
				args = values.map((value) => value === undefined ? null : value);
				return statement;
			},
			async first<T>(column?: string) {
				const row = native.get(...(args as any[])) as Record<string, unknown> | undefined;
				if (!row) return null;
				return (column ? row[column] : row) as T;
			},
			async all<T>() {
				return { results: native.all(...(args as any[])) as T[], success: true };
			},
			async run() {
				const result = native.run(...(args as any[]));
				return {
					success: true,
					results: [],
					meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid), duration: 0, size_after: 0, rows_read: 0, rows_written: Number(result.changes) },
				};
			},
		};
		return statement;
	};
	const db = {
		prepare,
		async batch(statements: Array<{ run: () => Promise<unknown> }>) {
			for (const statement of statements) await statement.run();
			return [];
		},
	} as unknown as D1Database;
	return { db, sqlite };
}

function studioEnv(db: D1Database) {
	return {
		DB: db,
		TOTP_SECRET,
		SESSION_SECRET: 'test-studio-session-secret',
		DEEPSEEK_API_KEY: 'test-key',
		ASIDE_SYNC_SECRET: 'test-secret',
		STUDIO_LOGIN_RATE_LIMITER: { limit: async () => ({ success: true }) },
	} as unknown as Env;
}

function mockDeepSeek() {
	return vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
		const body = JSON.parse(String(init?.body)) as { messages: Array<{ role: string; content: string }> };
		const prompt = body.messages[1]!.content;
		const english = prompt.includes('into English');
		const title = english ? 'English title' : 'Titre français';
		const summary = english ? 'English summary.' : 'Résumé français.';
		const tags = english ? ['Markets', 'Valuation'] : ['Marchés', 'Valorisation'];
		const content = english ? '## English body\n\nTranslated paragraph.' : '## Corps français\n\nParagraphe traduit.';
		return new Response(JSON.stringify({
			choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ title, summary, tags, content }) } }],
		}), { status: 200, headers: { 'Content-Type': 'application/json' } });
	});
}

const sourceInput = {
	title: '市场估值与回报',
	summary: '一段关于市场估值的中文摘要。',
	tags: ['市场', '估值'],
	content: '## 第一节\n\n这是中文正文。\n\n![图表](/charts/test.png "图表标题")',
	date: '2027-01-02',
	topics: ['investment', 'valuation'] as const,
};

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('Studio authentication', () => {
	it('accepts the current TOTP code once and signs a verified session', async () => {
		const timestamp = 1_800_000_000_000;
		const code = await generateStudioTotpCode(TOTP_SECRET, timestamp);
		expect(code).toMatch(/^\d{6}$/u);
		const counter = await matchingStudioTotpCounter(TOTP_SECRET, code, timestamp);
		expect(counter).not.toBeNull();
		expect(await matchingStudioTotpCounter(TOTP_SECRET, '000000', timestamp)).toBeNull();

		const { db } = studioDatabase();
		expect(await claimStudioTotpCounter(db, counter!)).toBe(true);
		expect(await claimStudioTotpCounter(db, counter!)).toBe(false);

		const env = { SESSION_SECRET: 'session-secret' } as Pick<Env, 'SESSION_SECRET'>;
		const session = await createStudioSession(env);
		expect(await authenticatedStudio(env, session)).toBe(true);
		expect(await authenticatedStudio(env, `${session}x`)).toBe(false);
		expect(await authenticatedStudio(env, '')).toBe(false);
	});
});

describe('Studio translation cache', () => {
	it('reuses translated fields whose Chinese source did not change', async () => {
		const source = { title: '标题', summary: '摘要', tags: ['标签'], content: '正文' };
		const hashes = await hashStudioFields(source);
		const existing: StudioTranslationPayload = {
			title: 'Title', summary: 'Summary', tags: ['Tag'], content: 'Body', fieldHashes: hashes,
		};
		const changed = { ...source, title: '新标题' };
		const changedHashes = await hashStudioFields(changed);
		expect(changedTranslationFields(existing, changedHashes)).toEqual(['title']);
		const merged = mergeStudioTranslation(existing, changedHashes, { title: 'New title' });
		expect(merged).toMatchObject({
			title: 'New title', summary: 'Summary', tags: ['Tag'], content: 'Body', fieldHashes: changedHashes,
		});
	});

	it('sends only requested source fields to DeepSeek and validates the returned translation', async () => {
		const fetchMock = mockDeepSeek();
		vi.stubGlobal('fetch', fetchMock);
		const translated = await translateStudioFields(
			{ DEEPSEEK_API_KEY: 'test-key' },
			sourceInput,
			'en',
			['title', 'summary', 'content'],
		);
		expect(translated).toEqual({
			title: 'English title',
			summary: 'English summary.',
			content: '## English body\n\nTranslated paragraph.',
		});
		expect(fetchMock).toHaveBeenCalledOnce();
		const body = JSON.parse(String((fetchMock.mock.calls[0]![1] as RequestInit).body)) as { messages: Array<{ content: string }> };
		expect(body.messages[1]!.content).toContain('into English');
		expect(body.messages[1]!.content).toContain('title, summary, content');
	});
});

describe('Studio article storage', () => {
	it('imports all existing essays once, with Chinese as source and untouched translations', async () => {
		const { db } = studioDatabase();
		await ensureStudioSeed(db);
		await ensureStudioSeed(db);
		const count = await db.prepare('SELECT COUNT(*) AS count FROM blog_studio_articles').first<{ count: number }>();
		expect(count?.count).toBe(33);
		const article = await getStudioArticle(db, 'before-the-storm');
		expect(article?.source.title).toBe('山雨欲来风满楼');
		expect(article?.translations.en?.title).toBe('Before the Storm');
		expect(article?.translations.fr?.title).toBe('Avant la tempête');
		expect(article?.isPublished).toBe(false);
		expect(await listPublishedStudioSummaries(db)).toEqual([]);
	});

	it('publishes an edited legacy article without calling DeepSeek when only metadata changes', async () => {
		const { db } = studioDatabase();
		const fetchMock = vi.fn(async () => { throw new Error('DeepSeek should not have been called.'); });
		vi.stubGlobal('fetch', fetchMock);
		const env = studioEnv(db);
		await ensureStudioSeed(db);
		const existing = await getStudioArticle(db, 'before-the-storm');
		expect(existing).not.toBeNull();
		const saved = await updateStudioArticle(env, 'before-the-storm', {
			title: existing!.source.title,
			summary: existing!.source.summary,
			tags: existing!.source.tags,
			content: existing!.source.content,
			date: '2026-12-29',
			topics: ['investment', 'fed'],
		});
		expect(saved.isPublished).toBe(true);
		expect(saved.date).toBe('2026-12-29');
		expect(saved.topics).toEqual(['investment', 'fed']);
		expect(saved.translations.en?.content).toBe(existing!.translations.en?.content);
		expect(fetchMock).not.toHaveBeenCalled();
		const summaries = await listPublishedStudioSummaries(db);
		expect(summaries).toContainEqual(expect.objectContaining({ slug: 'before-the-storm', managed: true }));
		expect('content' in summaries[0]!).toBe(false);
		expect((await getPublishedStudioArticle(db, 'before-the-storm'))?.content.zh).toBe(existing!.source.content);
	});

	it('creates a new article with generated English and French, then reuses unaffected fields on edits', async () => {
		const { db } = studioDatabase();
		const fetchMock = mockDeepSeek();
		vi.stubGlobal('fetch', fetchMock);
		const env = studioEnv(db);
		const created = await createStudioArticle(env, 'studio-test-article', parseStudioInput(sourceInput));
		expect(created.isPublished).toBe(true);
		expect(created.translations.en).toMatchObject({ title: 'English title', tags: ['Markets', 'Valuation'] });
		expect(created.translations.fr).toMatchObject({ title: 'Titre français', tags: ['Marchés', 'Valorisation'] });
		expect(fetchMock).toHaveBeenCalledTimes(2);

		const summaries = await listPublishedStudioSummaries(db);
		expect(summaries).toContainEqual(expect.objectContaining({
			slug: 'studio-test-article',
			title: expect.objectContaining({ zh: '市场估值与回报', en: 'English title', fr: 'Titre français' }),
			managed: true,
		}));
		expect('content' in summaries.find((item) => item.slug === 'studio-test-article')!).toBe(false);
		expect(await studioSearchEntries(db, 'zh')).toMatchObject({ 'studio-test-article': sourceInput.content });
		expect(await studioSearchEntries(db, 'en')).toMatchObject({ 'studio-test-article': '## English body\n\nTranslated paragraph.' });

		const updated = await updateStudioArticle(env, 'studio-test-article', parseStudioInput({ ...sourceInput, title: '新的标题' }));
		expect(updated.translations.en).toMatchObject({
			title: 'English title',
			summary: 'English summary.',
			content: '## English body\n\nTranslated paragraph.',
		});
		expect(updated.translations.fr?.summary).toBe('Résumé français.');
		expect(fetchMock).toHaveBeenCalledTimes(4);
		for (const call of fetchMock.mock.calls.slice(2)) {
			const body = JSON.parse(String((call[1] as RequestInit).body)) as { messages: Array<{ content: string }> };
			expect(body.messages[1]!.content).toContain('title');
			expect(body.messages[1]!.content).not.toContain('summary, tags, content');
		}
	});

	it('rejects invalid input and duplicate slugs before any model call', async () => {
		const { db } = studioDatabase();
		const env = studioEnv(db);
		expect(() => parseStudioInput({ ...sourceInput, date: '2027-13-01' })).toThrow(StudioArticleError);
		expect(() => parseStudioInput({ ...sourceInput, topics: [] })).toThrow(StudioArticleError);
		expect(() => parseStudioInput({ ...sourceInput, tags: [] })).toThrow(StudioArticleError);
		vi.stubGlobal('fetch', mockDeepSeek());
		const created = await createStudioArticle(env, 'duplicate-slug', parseStudioInput(sourceInput));
		expect(created.slug).toBe('duplicate-slug');
		await expect(createStudioArticle(env, 'duplicate-slug', parseStudioInput(sourceInput))).rejects.toMatchObject({ status: 409 });
		await expect(createStudioArticle(env, 'Bad slug!', parseStudioInput(sourceInput))).rejects.toMatchObject({ status: 400 });
	});

	it('protects the Studio API with the TOTP session and same-origin writes', async () => {
		const { db } = studioDatabase();
		const env = studioEnv(db);
		const origin = 'http://localhost';
		const unauthorized = await app.request('/api/studio/articles', {}, env);
		expect(unauthorized.status).toBe(401);
		const code = await generateStudioTotpCode(TOTP_SECRET);
		const login = await app.request('/api/studio/login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Origin: origin, 'CF-Connecting-IP': '203.0.113.9' },
			body: JSON.stringify({ code }),
		}, env);
		expect(login.status).toBe(200);
		const cookie = login.headers.get('set-cookie')?.split(';')[0] ?? '';
		expect(cookie).toContain('blog_studio_session=');
		const replay = await app.request('/api/studio/login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Origin: origin, 'CF-Connecting-IP': '203.0.113.9' },
			body: JSON.stringify({ code }),
		}, env);
		expect(replay.status).toBe(401);

		const session = await app.request('/api/studio/session', { headers: { Cookie: cookie } }, env);
		expect(session.status).toBe(200);
		const list = await app.request('/api/studio/articles', { headers: { Cookie: cookie } }, env);
		expect(list.status).toBe(200);
		const payload = await list.json<{ articles: Array<{ slug: string }> }>();
		expect(payload.articles).toHaveLength(33);

		const badOrigin = await app.request('/api/studio/articles', {
			method: 'POST',
			headers: { Cookie: cookie, Origin: 'https://evil.example', 'Content-Type': 'application/json' },
			body: JSON.stringify({ ...sourceInput, slug: 'new-api-article' }),
		}, env);
		expect(badOrigin.status).toBe(403);

		vi.stubGlobal('fetch', mockDeepSeek());
		const create = await app.request('/api/studio/articles', {
			method: 'POST',
			headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
			body: JSON.stringify({ ...sourceInput, slug: 'new-api-article' }),
		}, env);
		expect(create.status).toBe(201);
		const posts = await app.request('/api/posts', {}, env);
		const publicPayload = await posts.json<{ posts: Array<{ slug: string; managed?: boolean; content?: unknown }> }>();
		expect(publicPayload.posts).toContainEqual(expect.objectContaining({ slug: 'new-api-article', managed: true }));
		expect('content' in publicPayload.posts.find((post) => post.slug === 'new-api-article')!).toBe(false);
		const detail = await app.request('/api/posts/new-api-article', {}, env);
		expect(detail.status).toBe(200);
		await expect(detail.json()).resolves.toMatchObject({ post: { slug: 'new-api-article', managed: true, content: { zh: sourceInput.content } } });
	});
});
