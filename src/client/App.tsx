import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import SiteFooter from './components/SiteFooter';
import SiteHeader from './components/SiteHeader';
import { findEssay, mergeEssayLists } from './content/catalog';
import { resolveArchiveState } from './lib/archive';
import { getCopy } from './lib/i18n';
import { articleMarkdownUrl, articleStructuredData, SITE_URL } from './lib/metadata';
import { HTML_LANG, LOCALES, OG_LOCALE, type Locale } from './lib/locale';
import { localizedRoute, parseRoute } from './lib/routes';
import { useRemoteEssay } from './lib/useRemoteEssay';
import { useSyncedPosts } from './lib/useSyncedPosts';
import ChartsPage from './pages/ChartsPage';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';

const MarketsPage = lazy(() => import('./pages/MarketsPage'));
const MacroPage = lazy(() => import('./pages/MacroPage'));
const MajorCompaniesPage = lazy(() => import('./pages/MajorCompaniesPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const FedSentimentPage = lazy(() => import('./pages/FedSentimentPage'));
const StudioPage = lazy(() => import('./pages/StudioPage'));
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

function setRobotsNoindex(noindex: boolean) {
	let element = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
	if (!noindex) {
		element?.remove();
		return;
	}
	if (!element) {
		element = document.createElement('meta');
		element.name = 'robots';
		document.head.appendChild(element);
	}
	element.content = 'noindex, nofollow';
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
	const listedEssay = route.page === 'essay' && route.slug ? findEssay(route.slug, allEssays) : undefined;
	const needsManagedContent = route.page === 'essay' && listedEssay?.managed === true;
	const { essay: managedEssay, failed: managedEssayFailed } = useRemoteEssay(
		needsManagedContent ? listedEssay?.slug ?? null : null,
		needsManagedContent,
	);
	const allEssaysWithContent = useMemo(() => {
		if (!managedEssay) return allEssays;
		return allEssays.map((entry) => entry.slug === managedEssay.slug ? { ...entry, ...managedEssay, managed: true } : entry);
	}, [allEssays, managedEssay]);
	const essay = route.page === 'essay' && route.slug ? findEssay(route.slug, allEssaysWithContent) : undefined;
	const staticEssay = route.page === 'essay' && route.slug ? findEssay(route.slug) : undefined;
	const pendingEssay = route.page === 'essay' && Boolean(route.slug) && (
		(!essay && !syncedLoaded)
		|| (needsManagedContent && !managedEssay && !managedEssayFailed)
	);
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
			: route.page === 'markets'
				? `${c.markets.title} — ${c.brand}`
			: route.page === 'markets-macro'
				? `${c.markets.macro.title} — ${c.brand}`
			: route.page === 'markets-major-companies'
				? `${c.markets.majorCompanies.title} — ${c.brand}`
			: route.page === 'charts'
				? `${c.charts.title} — ${c.brand}`
			: route.page === 'about'
				? `${c.about.title} — ${c.brand}`
			: route.page === 'fed-sentiment'
				? `${c.fedSentiment.title} — ${c.brand}`
			: route.page === 'studio'
				? `Studio — ${c.brand}`
			: route.page === 'not-found'
				? `404 — ${c.brand}`
				: c.brand;
		const description = essay?.summary[locale]
			?? (route.page === 'not-found' ? c.notFound.body : route.page === 'markets' ? c.markets.description : route.page === 'markets-macro' ? c.markets.macro.description : route.page === 'markets-major-companies' ? c.markets.majorCompanies.description : route.page === 'charts' ? c.charts.description : route.page === 'about' ? c.about.description : route.page === 'fed-sentiment' ? c.fedSentiment.description : route.page === 'studio' ? 'Kertin Blog Studio' : c.archive.description);
		setMeta('meta[name="description"]', description);
		setMeta('meta[property="og:title"]', document.title);
		setMeta('meta[property="og:description"]', description);
		setMeta('meta[property="og:locale"]', OG_LOCALE[locale]);
		setOgLocaleAlternates(locale);
		setMeta('meta[property="og:type"]', essay ? 'article' : 'website');
		const shareImage = essay?.gallery?.[0]?.url ? `${SITE_URL}${essay.gallery[0].url}` : `${SITE_URL}/og-image.png`;
		setMeta('meta[property="og:image"]', shareImage);
		setMeta('meta[name="twitter:image"]', shareImage);
		const canonical = `${SITE_URL}${localizedRoute(route, locale)}`;
		setMeta('meta[property="og:url"]', canonical);
		setCanonical(canonical);
		for (const code of LOCALES) setHreflang(HTML_LANG[code], `${SITE_URL}${localizedRoute(route, code)}`);
		setHreflang('x-default', `${SITE_URL}${localizedRoute(route, 'en')}`);
		setArticleMarkdownLink(staticEssay && !essay?.managed ? articleMarkdownUrl(staticEssay.slug, locale) : null);
		setArticleStructuredData(essay ? articleStructuredData(essay, locale) : null);
		setRobotsNoindex(route.page === 'studio');
	}, [locale, route.page, essay, staticEssay, pendingEssay, c]);

	if (route.page === 'studio') {
		return (
			<Suspense fallback={<main id="main" className="studio-page"><div className="studio-loading">Studio…</div></main>}>
				<StudioPage locale={locale} />
			</Suspense>
		);
	}

	const page = route.page === 'home'
		? <HomePage locale={locale} year={archive.year} tag={archive.tag} sort={archive.sort} allEssays={allEssays} query={query} onQueryChange={updateQuery} preloadEssay={preloadEssayRoute} />
		: route.page === 'markets'
			? <MarketsPage locale={locale} />
		: route.page === 'markets-macro'
			? <MacroPage locale={locale} />
		: route.page === 'markets-major-companies'
			? <MajorCompaniesPage locale={locale} />
		: route.page === 'charts'
			? <ChartsPage locale={locale} />
		: route.page === 'about'
			? <AboutPage locale={locale} />
		: route.page === 'fed-sentiment'
			? <FedSentimentPage locale={locale} />
		: route.page === 'essay' && pendingEssay
				? (
					<main id="main" className="archive-page">
						<div className="container">
							<div className="empty-year">
								<p className="empty-title">{c.article.loading}</p>
							</div>
						</div>
					</main>
				)
		: route.page === 'essay' && managedEssayFailed
			? (
				<main id="main" className="article-page">
					<div className="container">
						<div className="empty-year">
							<p className="empty-title">{c.recovery.title}</p>
							<p>{c.recovery.body}</p>
							<button type="button" className="site-error-reload" onClick={() => window.location.reload()}>{c.recovery.reload}</button>
						</div>
					</div>
				</main>
			)
		: essay
			? <LazyEssayPage locale={locale} slug={essay.slug} allEssays={allEssaysWithContent} />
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
								<p className="empty-title">{route.page === 'markets' ? c.markets.title : route.page === 'markets-macro' ? c.markets.macro.title : route.page === 'markets-major-companies' ? c.markets.majorCompanies.title : route.page === 'charts' ? c.charts.title : route.page === 'about' ? c.about.title : route.page === 'fed-sentiment' ? c.fedSentiment.title : c.article.loading}</p>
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
