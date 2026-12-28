import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import SiteFooter from './components/SiteFooter';
import SiteHeader from './components/SiteHeader';
import { findEssay, mergeEssayLists } from './content/catalog';
import { findGuide } from './content/guides';
import { resolveArchiveState } from './lib/archive';
import { getCopy } from './lib/i18n';
import { articleMarkdownUrl, articleStructuredData, guideMarkdownUrl, guideStructuredData, SITE_URL } from './lib/metadata';
import { HTML_LANG, LOCALES, OG_LOCALE, type Locale } from './lib/locale';
import { localizedRoute, parseRoute } from './lib/routes';
import { useSyncedPosts } from './lib/useSyncedPosts';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';

const ChartsPage = lazy(() => import('./pages/ChartsPage'));
const LazyGuidesPage = lazy(() => import('./pages/GuidesPage'));
const LazyGuidePage = lazy(() => import('./pages/GuidePage'));
const loadEssayPage = () => import('./pages/EssayPage');
const LazyEssayPage = lazy(loadEssayPage);

function setMeta(selector: string, content: string) {
	let element = document.head.querySelector<HTMLMetaElement>(selector);
	if (!element) {
		element = document.createElement('meta');
		if (selector.includes('property=')) {
			const property = selector.match(/property="([^"]+)"/)?.[1];
			if (property) element.setAttribute('property', property);
		} else if (selector.includes('name=')) {
			const name = selector.match(/name="([^"]+)"/)?.[1];
			if (name) element.setAttribute('name', name);
		}
		document.head.appendChild(element);
	}
	element.setAttribute('content', content);
}

function setCanonical(href: string) {
	let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
	if (!link) {
		link = document.createElement('link');
		link.rel = 'canonical';
		document.head.appendChild(link);
	}
	link.href = href;
}

function setHreflang(language: string, href: string) {
	let link = document.head.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${language}"]`);
	if (!link) {
		link = document.createElement('link');
		link.rel = 'alternate';
		link.hreflang = language;
		document.head.appendChild(link);
	}
	link.href = href;
}

function setOgLocaleAlternates(current: Locale) {
	document.head.querySelectorAll('meta[property="og:locale:alternate"]').forEach((meta) => meta.remove());
	for (const code of LOCALES) {
		if (code === current) continue;
		const meta = document.createElement('meta');
		meta.setAttribute('property', 'og:locale:alternate');
		meta.setAttribute('content', OG_LOCALE[code]);
		document.head.appendChild(meta);
	}
}

function setArticleMarkdownLink(href: string | null) {
	let link = document.head.querySelector<HTMLLinkElement>('link[rel="alternate"][title="Article Markdown"]');
	if (!href) {
		link?.remove();
		return;
	}
	if (!link) {
		link = document.createElement('link');
		link.rel = 'alternate';
		link.type = 'text/markdown';
		link.title = 'Article Markdown';
		document.head.appendChild(link);
	}
	link.href = href;
}

function setArticleStructuredData(data: object | null) {
	let script = document.getElementById('article-structured-data') as HTMLScriptElement | null;
	if (!data) {
		script?.remove();
		return;
	}
	if (!script) {
		script = document.createElement('script');
		script.id = 'article-structured-data';
		script.type = 'application/ld+json';
		document.head.appendChild(script);
	}
	script.textContent = JSON.stringify(data);
}

export default function App() {
	const route = parseRoute(window.location.pathname);
	const { locale } = route;
	const c = getCopy(locale);
	const { posts: syncedPosts, loaded: syncedLoaded } = useSyncedPosts(route.page === 'home' || route.page === 'essay');
	const allEssays = useMemo(() => mergeEssayLists(syncedPosts), [syncedPosts]);
	const essay = route.page === 'essay' && route.slug ? findEssay(route.slug, allEssays) : undefined;
	const staticEssay = route.page === 'essay' && route.slug ? findEssay(route.slug) : undefined;
	const pendingEssay = route.page === 'essay' && Boolean(route.slug) && !essay && !syncedLoaded;
	const guide = route.page === 'guide' && route.slug ? findGuide(route.slug) : undefined;
	const [locationSearch, setLocationSearch] = useState(() => (route.page === 'home' ? window.location.search : ''));
	const search = route.page === 'home' ? locationSearch : '';
	const query = route.page === 'home' ? new URLSearchParams(locationSearch).get('q') ?? '' : '';
	const archive = route.page === 'home' ? resolveArchiveState(search, new Date().getFullYear(), allEssays) : { year: null, tag: null, sort: 'desc' as const };

	const updateQuery = (nextQuery: string) => {
		const params = new URLSearchParams(locationSearch);
		if (nextQuery) params.set('q', nextQuery);
		else params.delete('q');
		const nextSearch = params.toString() ? `?${params.toString()}` : '';
		window.history.replaceState(null, '', `${window.location.pathname}${nextSearch}${window.location.hash}`);
		setLocationSearch(nextSearch);
	};
	const preloadEssayRoute = (slug: string, targetLocale: Locale) => {
		void loadEssayPage()
			.then((module) => module.preloadEssay(slug, targetLocale))
			.catch(() => undefined);
	};

	useEffect(() => {
		document.documentElement.lang = c.htmlLang;
		document.title = essay
			? `${essay.title[locale]} — ${c.brand}`
			: guide
				? `${guide.title[locale]} — ${c.brand}`
				: route.page === 'charts'
					? `${c.charts.title} — ${c.brand}`
					: route.page === 'guides'
						? `${c.guides.title} — ${c.brand}`
						: route.page === 'not-found'
							? `404 — ${c.brand}`
							: c.brand;
		const description = essay?.summary[locale]
			?? guide?.summary[locale]
			?? (route.page === 'not-found'
				? c.notFound.body
				: route.page === 'charts'
					? c.charts.description
					: route.page === 'guides'
						? c.guides.description
						: c.archive.description);
		setMeta('meta[name="description"]', description);
		setMeta('meta[property="og:title"]', document.title);
		setMeta('meta[property="og:description"]', description);
		setMeta('meta[property="og:locale"]', OG_LOCALE[locale]);
		setOgLocaleAlternates(locale);
		setMeta('meta[property="og:type"]', essay || guide ? 'article' : 'website');
		const shareImage = essay?.gallery?.[0]?.url ? `${SITE_URL}${essay.gallery[0].url}` : `${SITE_URL}/og-image.png`;
		setMeta('meta[property="og:image"]', shareImage);
		setMeta('meta[name="twitter:image"]', shareImage);
		const canonical = `${SITE_URL}${localizedRoute(route, locale)}`;
		setMeta('meta[property="og:url"]', canonical);
		setCanonical(canonical);
		for (const code of LOCALES) setHreflang(HTML_LANG[code], `${SITE_URL}${localizedRoute(route, code)}`);
		setHreflang('x-default', `${SITE_URL}${localizedRoute(route, 'en')}`);
		setArticleMarkdownLink(staticEssay ? articleMarkdownUrl(staticEssay.slug, locale) : guide ? guideMarkdownUrl(guide.slug, locale) : null);
		setArticleStructuredData(essay ? articleStructuredData(essay, locale) : guide ? guideStructuredData(guide, locale) : null);
	}, [locale, route.page, essay, staticEssay, pendingEssay, guide, c]);

	const page = route.page === 'home'
		? <HomePage locale={locale} year={archive.year} tag={archive.tag} sort={archive.sort} allEssays={allEssays} query={query} onQueryChange={updateQuery} preloadEssay={preloadEssayRoute} />
		: route.page === 'charts'
			? <ChartsPage locale={locale} />
		: route.page === 'guides'
			? <LazyGuidesPage locale={locale} />
			: route.page === 'guide' && guide
				? <LazyGuidePage locale={locale} slug={guide.slug} />
		: essay
			? <LazyEssayPage locale={locale} slug={essay.slug} allEssays={allEssays} />
			: pendingEssay
				? (
					<main id="main" className="archive-page">
						<div className="container">
							<div className="empty-year">
								<p className="empty-title">{c.article.loading}</p>
							</div>
						</div>
					</main>
				)
			: <NotFoundPage locale={locale} />;

	return (
		<div className="site-shell">
			<a className="skip-link" href="#main">{c.skipToContent}</a>
			<SiteHeader locale={locale} route={route} search={search} />
			<Suspense
				fallback={(
					<main id="main" className="archive-page" aria-busy="true">
						<div className="container">
							<div className="empty-year">
								<p className="empty-title">
									{route.page === 'charts' ? c.charts.title : route.page === 'guides' || route.page === 'guide' ? c.guides.title : c.article.loading}
								</p>
							</div>
						</div>
					</main>
				)}
			>
				{page}
			</Suspense>
			<SiteFooter locale={locale} />
		</div>
	);
}
