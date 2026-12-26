export type Locale = 'en' | 'zh';

export const HTML_LANG: Record<Locale, string> = { en: 'en', zh: 'zh-CN' };
export const LOCALE_STORAGE_KEY = 'kertin-notes:locale';

export function otherLocale(locale: Locale): Locale {
	return locale === 'en' ? 'zh' : 'en';
}

export function readStoredLocale(): Locale | null {
	if (typeof window === 'undefined') return null;
	try {
		const value = window.localStorage.getItem(LOCALE_STORAGE_KEY);
		return value === 'en' || value === 'zh' ? value : null;
	} catch {
		return null;
	}
}

export function rememberLocale(locale: Locale) {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
	} catch {
		// Storage can be unavailable in private or locked-down contexts.
	}
}
