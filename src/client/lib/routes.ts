import { HTML_LANG, LOCALE_PREFIX, LOCALES, type Locale } from './locale';

export const DEFAULT_LOCALE: Locale = 'en';
export type PageName = 'home' | 'essay' | 'markets' | 'markets-macro' | 'markets-major-companies' | 'charts' | 'about' | 'fed-sentiment' | 'studio' | 'not-found';

export function isMarketsPage(page: PageName) {
	return page === 'markets' || page === 'markets-macro' || page === 'markets-major-companies';
}

export type Route = {
	locale: Locale;
	page: PageName;
	slug?: string;
};

export function parseRoute(pathname: string): Route {
	const parts = pathname.split('/').filter(Boolean);
	let locale: Locale = DEFAULT_LOCALE;
	if (parts[0] === 'en') {
		// Legacy English URLs stay readable; canonical English URLs have no prefix.
		parts.shift();
	} else if (parts[0] && (LOCALES as readonly string[]).includes(parts[0])) {
		locale = parts[0] as Locale;
		parts.shift();
	}
	if (parts.length === 0) return { locale, page: 'home' };
	if (parts.length === 1 && parts[0] === 'markets') return { locale, page: 'markets' };
	if (parts.length === 2 && parts[0] === 'markets' && parts[1] === 'macro') return { locale, page: 'markets-macro' };
	if (parts.length === 2 && parts[0] === 'markets' && parts[1] === 'major-companies') return { locale, page: 'markets-major-companies' };
	if (parts.length === 1 && parts[0] === 'charts') return { locale, page: 'charts' };
	if (parts.length === 1 && parts[0] === 'about') return { locale, page: 'about' };
	if (parts.length === 1 && parts[0] === 'fed-sentiment') return { locale, page: 'fed-sentiment' };
	if (parts.length === 1 && parts[0] === 'studio') return { locale, page: 'studio' };
	if (parts.length === 2 && parts[0] === 'essays' && parts[1]) {
		let slug = parts[1];
		try {
			slug = decodeURIComponent(slug);
		} catch {
			return { locale, page: 'not-found' };
		}
		return { locale, page: 'essay', slug };
	}
	return { locale, page: 'not-found' };
}

export function routePath(locale: Locale, page: PageName, slug?: string): string {
	const prefix = LOCALE_PREFIX[locale];
	if (page === 'home') return prefix || '/';
	if (page === 'markets') return `${prefix}/markets`;
	if (page === 'markets-macro') return `${prefix}/markets/macro`;
	if (page === 'markets-major-companies') return `${prefix}/markets/major-companies`;
	if (page === 'charts') return `${prefix}/charts`;
	if (page === 'about') return `${prefix}/about`;
	if (page === 'fed-sentiment') return `${prefix}/fed-sentiment`;
	if (page === 'studio') return '/studio';
	if (page === 'essay' && slug) return `${prefix}/essays/${encodeURIComponent(slug)}`;
	return `${prefix}/404`;
}

export function localizedRoute(route: Route, locale: Locale): string {
	return routePath(locale, route.page, route.slug);
}
