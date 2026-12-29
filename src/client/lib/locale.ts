export const LOCALES = ['en', 'zh', 'fr'] as const;
export type Locale = (typeof LOCALES)[number];

export const HTML_LANG: Record<Locale, string> = { en: 'en', zh: 'zh-CN', fr: 'fr' };
export const OG_LOCALE: Record<Locale, string> = { en: 'en_US', zh: 'zh_CN', fr: 'fr_FR' };
export const LOCALE_PREFIX: Record<Locale, string> = { en: '', zh: '/zh', fr: '/fr' };
