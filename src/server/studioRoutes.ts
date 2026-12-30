import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import {
	StudioArticleError,
	createStudioArticle,
	getStudioArticle,
	listStudioArticles,
	parseStudioInput,
	updateStudioArticle,
} from './studio';
import {
	STUDIO_COOKIE,
	STUDIO_COOKIE_PATH,
	authenticatedStudio,
	claimStudioTotpCounter,
	createStudioSession,
	matchingStudioTotpCounter,
} from './studioAuth';
import { StudioTranslationError } from './studioTranslation';

const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const MAX_REQUEST_BYTES = 1_000_000;

export const studioRoutes = new Hono<{ Bindings: Env }>();

function requestOriginValid(c: { req: { header: (name: string) => string | undefined; url: string } }) {
	const origin = c.req.header('Origin');
	return Boolean(origin) && origin === new URL(c.req.url).origin;
}

function errorResponse(c: any, error: unknown) {
	if (error instanceof StudioArticleError || error instanceof StudioTranslationError) {
		return c.json({ error: error.message }, error.status);
	}
	console.error(JSON.stringify({ event: 'studio_request_failed', error: String(error) }));
	return c.json({ error: '写作台暂时无法完成请求，请稍后重试。' }, 500);
}

async function readJsonBody(c: any) {
	const length = Number(c.req.header('Content-Length') ?? 0);
	if (length > MAX_REQUEST_BYTES) throw new StudioArticleError(400, '这篇文章太大了，无法保存。');
	const raw = await c.req.text();
	if (raw.length > MAX_REQUEST_BYTES) throw new StudioArticleError(400, '这篇文章太大了，无法保存。');
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		throw new StudioArticleError(400, '请求内容不是有效的 JSON。');
	}
	if (!body || typeof body !== 'object' || Array.isArray(body)) throw new StudioArticleError(400, '文章内容格式不正确。');
	return body as Record<string, unknown>;
}

studioRoutes.use('*', async (c, next) => {
	c.header('Cache-Control', 'no-store');
	if (c.req.path === '/api/studio/login' || c.req.path === '/api/studio/logout') return next();
	if (!(await authenticatedStudio(c.env, getCookie(c, STUDIO_COOKIE)))) {
		return c.json({ error: '请先登录写作台。' }, 401);
	}
	if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && !requestOriginValid(c)) {
		return c.json({ error: '请求来源无效。' }, 403);
	}
	await next();
});

studioRoutes.post('/login', async (c) => {
	if (!c.env.TOTP_SECRET || !c.env.SESSION_SECRET) {
		return c.json({ error: '写作台尚未配置登录凭据。' }, 503);
	}
	if (c.env.STUDIO_LOGIN_RATE_LIMITER) {
		const actor = c.req.header('CF-Connecting-IP') ?? 'unknown';
		const { success } = await c.env.STUDIO_LOGIN_RATE_LIMITER.limit({ key: `studio-login:${actor}` });
		if (!success) return c.json({ error: '尝试次数过多，请一分钟后再试。' }, 429, { 'Retry-After': '60' });
	}
	const length = Number(c.req.header('Content-Length') ?? 0);
	if (length > 4096) return c.json({ error: '请求过大。' }, 413);
	const body = await c.req.json<{ code?: unknown }>().catch((): { code?: unknown } => ({}));
	const code = typeof body.code === 'string' ? body.code.replace(/\s/gu, '') : '';
	const counter = await matchingStudioTotpCounter(c.env.TOTP_SECRET, code);
	if (counter === null || !(await claimStudioTotpCounter(c.env.DB, counter))) {
		return c.json({ error: '验证码不正确或已经使用，请重新输入。' }, 401);
	}
	const token = await createStudioSession(c.env);
	setCookie(c, STUDIO_COOKIE, token, {
		httpOnly: true,
		secure: new URL(c.req.url).protocol === 'https:',
		sameSite: 'Strict',
		path: STUDIO_COOKIE_PATH,
		maxAge: SESSION_MAX_AGE_SECONDS,
	});
	return c.json({ ok: true });
});

studioRoutes.post('/logout', (c) => {
	deleteCookie(c, STUDIO_COOKIE, { path: STUDIO_COOKIE_PATH });
	return c.json({ ok: true });
});

studioRoutes.get('/session', (c) => c.json({ authenticated: true }));

studioRoutes.get('/articles', async (c) => {
	try {
		return c.json({ articles: await listStudioArticles(c.env.DB) });
	} catch (error) {
		return errorResponse(c, error);
	}
});

studioRoutes.get('/articles/:slug', async (c) => {
	try {
		const article = await getStudioArticle(c.env.DB, c.req.param('slug'));
		if (!article) return c.json({ error: '找不到这篇文章。' }, 404);
		return c.json({ article });
	} catch (error) {
		return errorResponse(c, error);
	}
});

studioRoutes.post('/articles', async (c) => {
	try {
		const body = await readJsonBody(c);
		const slug = typeof body.slug === 'string' ? body.slug : '';
		const article = await createStudioArticle(c.env, slug, parseStudioInput(body));
		return c.json({ article }, 201);
	} catch (error) {
		return errorResponse(c, error);
	}
});

studioRoutes.put('/articles/:slug', async (c) => {
	try {
		const body = await readJsonBody(c);
		const article = await updateStudioArticle(c.env, c.req.param('slug'), parseStudioInput(body));
		return c.json({ article });
	} catch (error) {
		return errorResponse(c, error);
	}
});
