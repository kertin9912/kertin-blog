import type { Locale } from './locale';

export const copy = {
	en: {
		htmlLang: 'en',
		brand: "Kertin's blog",
		disclosure: 'All posts are coauthored by AI. This is not investment advice, just a personal record.',
		language: { label: 'Language', zh: '中文', en: 'EN' },
		theme: { toDark: 'Switch to dark mode', toLight: 'Switch to light mode' },
		archive: {
			title: 'Writing',
			description: 'A year-by-year, tag-browsable archive of writing.',
			yearLabel: 'Year',
			tagLabel: 'Tags',
			all: 'All',
			allYears: 'All years',
			sortLabel: 'Sort',
			oldestFirst: 'Oldest first',
			newestFirst: 'Newest first',
			tags: { investment: 'Investment', ai: 'AI' },
			emptyTitle: 'Nothing here yet.',
			emptyBody: 'Try another year or tag to keep browsing.',
		},
		article: {
			allPosts: 'All posts',
			previous: 'Previous',
			next: 'Next',
			record: 'Coauthored by AI. Kept as written on the date shown. Personal record, not investment advice.',
		},
		notFound: {
			title: 'Page not found',
			body: 'The address may have changed, or the page may never have existed.',
			back: 'Back to all posts',
		},
	},
	zh: {
		htmlLang: 'zh-CN',
		brand: "Kertin's blog",
		disclosure: '这里的所有文章均由 AI 共同撰写。这不是投资建议，只是个人记录。',
		language: { label: '语言', zh: '中文', en: 'EN' },
		theme: { toDark: '切换到深色模式', toLight: '切换到浅色模式' },
		archive: {
			title: '文章',
			description: '按年份与标签浏览的文章归档。',
			yearLabel: '年份',
			tagLabel: '标签',
			all: '全部',
			allYears: '全部年份',
			sortLabel: '排序',
			oldestFirst: '最早在前',
			newestFirst: '最新在前',
			tags: { investment: '投资', ai: 'AI' },
			emptyTitle: '这一年还没有文章。',
			emptyBody: '换一个年份或标签看看。',
		},
		article: {
			allPosts: '全部文章',
			previous: '上一篇',
			next: '下一篇',
			record: '本文由 AI 共同撰写。按原文日期保留。仅为个人记录，不构成投资建议。',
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
