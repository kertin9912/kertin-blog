import type { Essay } from '../content';
import type { Locale } from './locale';
import { routePath } from './routes';

export const SITE_URL = 'https://kertin-blog.kkertin1214.workers.dev';

export function articleMarkdownUrl(slug: string, locale: Locale) {
	return `${SITE_URL}${routePath(locale, 'essay', slug)}.md`;
}

export function articleStructuredData(essay: Essay, locale: Locale) {
	const url = `${SITE_URL}${routePath(locale, 'essay', essay.slug)}`;
	return {
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: essay.title[locale],
		description: essay.summary[locale],
		datePublished: essay.date,
		dateModified: essay.date,
		inLanguage: locale === 'zh' ? 'zh-CN' : 'en',
		url,
		mainEntityOfPage: { '@type': 'WebPage', '@id': url },
		image: `${SITE_URL}/og-image.png`,
		articleSection: essay.topics.join(', '),
		keywords: essay.tags[locale].join(', '),
		author: { '@type': 'Person', name: 'Kertin', url: 'https://github.com/kertin9912' },
		publisher: { '@type': 'Person', name: 'Kertin', url: 'https://github.com/kertin9912' },
	};
}
