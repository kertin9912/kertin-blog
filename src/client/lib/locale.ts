export const LOCALES = ['en', 'zh', 'fr', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];

export const HTML_LANG: Record<Locale, string> = { en: 'en', zh: 'zh-CN', fr: 'fr', ja: 'ja' };
export const OG_LOCALE: Record<Locale, string> = { en: 'en_US', zh: 'zh_CN', fr: 'fr_FR', ja: 'ja_JP' };
export const LOCALE_PREFIX: Record<Locale, string> = { en: '', zh: '/zh', fr: '/fr', ja: '/ja' };
