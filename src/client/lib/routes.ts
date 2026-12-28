import { HTML_LANG, LOCALE_PREFIX, LOCALES, type Locale } from './locale';

export const DEFAULT_LOCALE: Locale = 'en';
export type PageName = 'home' | 'essay' | 'charts' | 'guides' | 'guide' | 'not-found';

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
	if (parts.length === 1 && parts[0] === 'charts') return { locale, page: 'charts' };
	if (parts.length === 1 && parts[0] === 'guides') return { locale, page: 'guides' };
	if (parts.length === 2 && parts[0] === 'guides' && parts[1]) {
		let slug = parts[1];
		try {
			slug = decodeURIComponent(slug);
		} catch {
			return { locale, page: 'not-found' };
		}
		return { locale, page: 'guide', slug };
	}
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
	if (page === 'charts') return `${prefix}/charts`;
	if (page === 'guides') return `${prefix}/guides`;
	if (page === 'guide' && slug) return `${prefix}/guides/${encodeURIComponent(slug)}`;
	if (page === 'essay' && slug) return `${prefix}/essays/${encodeURIComponent(slug)}`;
	return `${prefix}/404`;
}

export function localizedRoute(route: Route, locale: Locale): string {
	return routePath(locale, route.page, route.slug);
}
