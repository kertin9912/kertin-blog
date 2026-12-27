import type { Locale } from './locale';

export const copy = {
	en: {
		htmlLang: 'en',
		brand: "kertin's blog",
		language: { label: 'Language', zh: '中文', en: 'EN' },
		theme: { toDark: 'Switch to dark mode', toLight: 'Switch to light mode' },
		archive: {
			title: 'Writing',
			description: 'A year-by-year archive of writing.',
			yearLabel: 'Choose a year',
			emptyTitle: 'Nothing here yet.',
			emptyBody: 'Choose another year to keep browsing.',
		},
		article: {
			allPosts: 'All posts',
			previous: 'Previous',
			next: 'Next',
			record: 'Kept as written on the date shown. Personal notes, not investment advice.',
		},
		notFound: {
			title: 'Page not found',
			body: 'The address may have changed, or the page may never have existed.',
			back: 'Back to all posts',
		},
	},
	zh: {
		htmlLang: 'zh-CN',
		brand: "kertin's blog",
		language: { label: '语言', zh: '中文', en: 'EN' },
		theme: { toDark: '切换到深色模式', toLight: '切换到浅色模式' },
		archive: {
			title: '文章',
			description: '按年份浏览的文章归档。',
			yearLabel: '选择年份',
			emptyTitle: '这一年还没有文章。',
			emptyBody: '换一个年份看看。',
		},
		article: {
			allPosts: '全部文章',
			previous: '上一篇',
			next: '下一篇',
			record: '按原文日期保留。仅为个人记录，不构成投资建议。',
		},
		notFound: {
			title: '页面不存在',
			body: '地址可能已经变化，或者这一页从未存在。',
			back: '返回全部文章',
		},
	},
} as const;

export function getCopy(locale: Locale) {
	return copy[locale];
}
