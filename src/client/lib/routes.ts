import type { Locale } from './locale';

export type PageName = 'home' | 'essay' | 'about' | 'not-found';

export type Route = {
	locale: Locale;
	page: PageName;
	slug?: string;
};

export function parseRoute(pathname: string): Route {
	const parts = pathname.split('/').filter(Boolean);
	let locale: Locale = 'zh';
	if (parts[0] === 'en') {
		locale = 'en';
		parts.shift();
	}
	if (parts.length === 0) return { locale, page: 'home' };
	if (parts.length === 1 && parts[0] === 'about') return { locale, page: 'about' };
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
	const prefix = locale === 'en' ? '/en' : '';
	if (page === 'home') return prefix || '/';
	if (page === 'about') return `${prefix}/about`;
	if (page === 'essay' && slug) return `${prefix}/essays/${encodeURIComponent(slug)}`;
	return `${prefix}/404`;
}

export function localizedRoute(route: Route, locale: Locale): string {
	return routePath(locale, route.page, route.slug);
}

export function pathWithStoredLocale(pathname: string, stored: Locale | null): string {
	if (stored === 'en' && pathname === '/') return '/en';
	return pathname;
}

export function sectionHref(locale: Locale, section: 'letters' | 'series'): string {
	return `${routePath(locale, 'home')}#${section}`;
}
