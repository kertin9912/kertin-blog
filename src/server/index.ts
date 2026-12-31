import { Hono } from 'hono';
import { isInflationMode, INFLATION_MODES } from '../shared/macro';
import { isMarketSymbol, MARKET_SYMBOLS } from '../shared/marketChart';
import { isFedLocale } from '../shared/fedSentiment';
import { loadFedSentiment } from './fedSentiment';
import { loadGdpNow } from './gdpNow';
import { FINANCE_MEDIA_SYNC_MAX_BATCH, loadFinanceMedia, syncFinanceMedia } from './financeMedia';
import { loadInflationNowcast } from './inflationNowcast';
import { loadMarketChart } from './marketChart';
import { loadMarketEvents, loadMarketSessions } from './marketPulse';
import { listSyncedPosts, parseSyncPost, SyncedPostError, upsertSyncedPost } from './syncedPosts';
import {
	getPublishedStudioArticle,
	listPublishedStudioSummaries,
	studioSearchEntries,
} from './studio';
import { studioRoutes } from './studioRoutes';
import { loadUsMacroDashboard } from './usMacro';

const app = new Hono<{ Bindings: Env }>();
const MAX_SYNC_REQUEST_BYTES = 45_000_000;

async function validSyncToken(request: Request, expected: string | undefined) {
	const value = request.headers.get('Authorization') ?? '';
	if (!expected || !value.startsWith('Bearer ')) return false;
	const supplied = value.slice('Bearer '.length).trim();
	if (supplied.length !== expected.length) return false;
	let difference = 0;
	for (let index = 0; index < supplied.length; index += 1) difference |= supplied.charCodeAt(index) ^ expected.charCodeAt(index);
	return difference === 0;
}

app.get('/api/health', (c) => c.json({ ok: true, service: 'kertin-blog' }));

app.get('/api/posts', async (c) => {
	c.header('Cache-Control', 'no-store');
	try {
		const [studio, synced] = await Promise.all([
			listPublishedStudioSummaries(c.env.DB),
			listSyncedPosts(c.env.DB),
		]);
		return c.json({ posts: [...studio, ...synced] });
	} catch (error) {
		console.error(JSON.stringify({ event: 'posts_list_failed', error: String(error) }));
		return c.json({ error: 'Could not load posts.', posts: [] }, 500);
	}
});

app.get('/api/posts/search-index', async (c) => {
	c.header('Cache-Control', 'no-store');
	const locale = c.req.query('locale');
	if (locale !== 'en' && locale !== 'zh' && locale !== 'fr') return c.json({ error: 'Choose en, zh or fr.' }, 400);
	try {
		return c.json({ entries: await studioSearchEntries(c.env.DB, locale) });
	} catch (error) {
		console.error(JSON.stringify({ event: 'studio_search_index_failed', error: String(error) }));
		return c.json({ entries: {} }, 500);
	}
});

app.get('/api/posts/:slug', async (c) => {
	c.header('Cache-Control', 'no-store');
	const slug = c.req.param('slug');
	try {
		const studio = await getPublishedStudioArticle(c.env.DB, slug);
		if (studio) return c.json({ post: studio });
		const synced = (await listSyncedPosts(c.env.DB)).find((post) => post.slug === slug);
		if (synced) return c.json({ post: synced });
		return c.json({ error: 'Post not found.' }, 404);
	} catch (error) {
		console.error(JSON.stringify({ event: 'post_detail_failed', slug, error: String(error) }));
		return c.json({ error: 'Could not load this post.' }, 500);
	}
});

app.get('/api/fed-sentiment', async (c) => {
	const locale = c.req.query('locale') ?? 'en';
	if (!isFedLocale(locale)) return c.json({ error: 'Choose en, zh or fr.' }, 400);
	c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
	try {
		return c.json(await loadFedSentiment(c.env.DB, locale));
	} catch (error) {
		console.error(JSON.stringify({ event: 'fed_sentiment_failed', locale, error: String(error) }));
		c.header('Cache-Control', 'no-store');
		c.header('Retry-After', '120');
		return c.json({ error: 'Fed sentiment readings are temporarily unavailable.' }, 503);
	}
});

app.get('/api/fed-sentiment/trend', async (c) => {
	c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
	try {
		const payload = await loadFedSentiment(c.env.DB, 'en');
		return c.json({
			asOf: payload.asOf,
			index: payload.index,
			dispersion: payload.dispersion,
			flow: payload.flow,
			changeSinceLastMeeting: payload.changeSinceLastMeeting,
			lastMeeting: payload.lastMeeting,
			nextMeeting: payload.nextMeeting,
			series: payload.series,
			fetchedAt: payload.fetchedAt,
			stale: payload.stale,
		});
	} catch (error) {
		console.error(JSON.stringify({ event: 'fed_sentiment_trend_failed', error: String(error) }));
		c.header('Cache-Control', 'no-store');
		c.header('Retry-After', '120');
		return c.json({ error: 'Fed sentiment readings are temporarily unavailable.' }, 503);
	}
});

app.get('/api/market/chart', async (c) => {
	const requested = (c.req.query('symbol') ?? 'QQQ').toUpperCase();
	if (!isMarketSymbol(requested)) return c.json({ error: `Choose one of ${MARKET_SYMBOLS.join(', ')}.` }, 400);
	c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=300');
	try {
		return c.json(await loadMarketChart(c.env, requested));
	} catch (error) {
		console.error(JSON.stringify({ event: 'market_chart_failed', symbol: requested, error: String(error) }));
		c.header('Cache-Control', 'no-store');
		c.header('Retry-After', '120');
		return c.json({ error: 'Prices are temporarily unavailable.' }, 503);
	}
});

app.get('/api/market/sessions', async (c) => {
	c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=300');
	try {
		return c.json(await loadMarketSessions(c.env));
	} catch (error) {
		console.error(JSON.stringify({ event: 'market_sessions_failed', error: String(error) }));
		c.header('Cache-Control', 'no-store');
		c.header('Retry-After', '120');
		return c.json({ error: 'Market sessions are temporarily unavailable.' }, 503);
	}
});

app.get('/api/market/events', async (c) => {
	c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=300');
	try {
		return c.json(await loadMarketEvents(c.env));
	} catch (error) {
		console.error(JSON.stringify({ event: 'market_events_failed', error: String(error) }));
		c.header('Cache-Control', 'no-store');
		c.header('Retry-After', '120');
		return c.json({ error: 'Market events are temporarily unavailable.' }, 503);
	}
});

app.get('/api/market/inflation', async (c) => {
	const requested = c.req.query('mode') ?? 'year';
	if (!isInflationMode(requested)) return c.json({ error: `Choose one of ${INFLATION_MODES.join(', ')}.` }, 400);
	c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=300');
	try {
		return c.json(await loadInflationNowcast(requested));
	} catch (error) {
		console.error(JSON.stringify({ event: 'inflation_nowcast_failed', mode: requested, error: String(error) }));
		c.header('Cache-Control', 'no-store');
		c.header('Retry-After', '120');
		return c.json({ error: 'Inflation nowcasts are temporarily unavailable.' }, 503);
	}
});

app.get('/api/market/gdpnow', async (c) => {
	c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=300');
	try {
		return c.json(await loadGdpNow());
	} catch (error) {
		console.error(JSON.stringify({ event: 'gdpnow_failed', error: String(error) }));
		c.header('Cache-Control', 'no-store');
		c.header('Retry-After', '120');
		return c.json({ error: 'The GDPNow nowcast is temporarily unavailable.' }, 503);
	}
});

app.get('/api/market/us-macro', async (c) => {
	c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=300');
	try {
		return c.json(await loadUsMacroDashboard());
	} catch (error) {
		console.error(JSON.stringify({ event: 'us_macro_dashboard_failed', error: String(error) }));
		c.header('Cache-Control', 'no-store');
		c.header('Retry-After', '120');
		return c.json({ error: 'The U.S. macro dashboard is temporarily unavailable.' }, 503);
	}
});

app.get('/api/charts/finance-media', async (c) => {
	c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=300');
	try {
		return c.json(await loadFinanceMedia(c.env));
	} catch (error) {
		console.error(JSON.stringify({ event: 'finance_media_list_failed', error: String(error) }));
		c.header('Cache-Control', 'no-store');
		c.header('Retry-After', '120');
		return c.json({ error: 'Financial media is temporarily unavailable.' }, 503);
	}
});

app.post('/api/sync/finance-media', async (c) => {
	if (!(await validSyncToken(c.req.raw, c.env.ASIDE_SYNC_SECRET))) return c.json({ error: 'Unauthorized.' }, 401);
	const offset = Number(c.req.query('offset') ?? '0');
	const limit = Number(c.req.query('limit') ?? '10');
	if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1 || limit > FINANCE_MEDIA_SYNC_MAX_BATCH) {
		return c.json({ error: `Provide a non-negative offset and a limit from 1 to ${FINANCE_MEDIA_SYNC_MAX_BATCH}.` }, 400);
	}
	c.header('Cache-Control', 'no-store');
	try {
		return c.json(await syncFinanceMedia(c.env, offset, limit));
	} catch (error) {
		console.error(JSON.stringify({ event: 'finance_media_sync_failed', offset, limit, error: String(error) }));
		return c.json({ error: 'Could not sync finance media.' }, 502);
	}
});

app.post('/api/sync/ramblings', async (c) => {
	if (!(await validSyncToken(c.req.raw, c.env.ASIDE_SYNC_SECRET))) return c.json({ error: 'Unauthorized.' }, 401);
	const length = Number(c.req.header('Content-Length') ?? 0);
	if (length > MAX_SYNC_REQUEST_BYTES) return c.json({ error: 'This sync request is too large.' }, 413);
	const raw = await c.req.text();
	if (raw.length > MAX_SYNC_REQUEST_BYTES) return c.json({ error: 'This sync request is too large.' }, 413);
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return c.json({ error: 'The sync request must be valid JSON.' }, 400);
	}
	try {
		const input = parseSyncPost(body);
		const result = await upsertSyncedPost(c.env, input);
		const origin = new URL(c.req.url).origin;
		return c.json({ post: result.post, created: result.created, url: `${origin}/essays/${encodeURIComponent(result.post.slug)}` }, result.created ? 201 : 200);
	} catch (error) {
		if (error instanceof SyncedPostError) return c.json({ error: error.message }, error.status);
		console.error(JSON.stringify({ event: 'rambling_blog_sync_failed', error: String(error) }));
		return c.json({ error: 'Could not publish this post to the blog.' }, 500);
	}
});

app.route('/api/studio', studioRoutes);

app.get('/media/:key{.+}', async (c) => {
	let key: string;
	try {
		key = decodeURIComponent(c.req.param('key'));
	} catch {
		return c.json({ error: 'Not found.' }, 404);
	}
	if ((!key.startsWith('ramblings/') && !key.startsWith('finance/')) || key.includes('..')) return c.json({ error: 'Not found.' }, 404);
	const object = await c.env.MEDIA.get(key);
	if (!object) return c.json({ error: 'Not found.' }, 404);
	const headers = new Headers();
	object.writeHttpMetadata(headers);
	headers.set('ETag', object.httpEtag);
	headers.set('Cache-Control', 'public, max-age=31536000, immutable');
	headers.set('X-Content-Type-Options', 'nosniff');
	headers.set('Content-Length', String(object.size));
	if (c.req.header('If-None-Match') === object.httpEtag) return new Response(null, { status: 304, headers });
	return new Response(object.body, { headers });
});

app.notFound((c) => c.json({ error: 'Not found.' }, 404));

export default app;
