import type { Locale } from './locale';

export const copy = {
	en: {
		htmlLang: 'en',
		brand: 'Kertin’s Investment Notes',
		brandSub: 'Notes on markets & cycles',
		nav: { letters: 'Letters', series: 'Series', about: 'About' },
		theme: { toDark: 'Switch to dark theme', toLight: 'Switch to light theme' },
		language: { label: 'Switch language', zh: '中文', en: 'EN' },
		hero: {
			eyebrow: 'Investment letters · Vol. 01',
			titleLead: 'Write the call,',
			titleAccent: 'before the outcome.',
			lede: 'Four letters from the 2022 bear market — written as it unfolded, kept as written. Notes on liquidity, cycles and the price of being early.',
			primary: 'Read the first letter',
			secondary: 'Explore the series',
			themes: ['Liquidity', 'Cycles', 'Price', 'Conviction'],
		},
		series: {
			eyebrow: 'The first series',
			count: 'Four letters',
			lede: 'Read in sequence for a complete argument, or open any letter on its own. Nothing has been edited with hindsight.',
		},
		letters: {
			eyebrow: 'The letters',
			title: 'An argument in four parts.',
			note: 'Written in chronological order. Dates are the argument’s timestamp.',
			read: 'Read the letter',
		},
		letter: {
			marked: 'Letter',
			by: 'By Kertin',
			themes: 'Themes',
			inSeries: 'In this series',
			previous: 'Previous letter',
			next: 'Next letter',
			back: 'All letters',
			record: 'Kept as written. Views are those of the date shown and are not investment advice.',
		},
		method: {
			eyebrow: 'A note on method',
			title: 'A view is only useful if it is dated.',
			body: 'Without a timestamp, conviction is easy to rewrite. These notes are published when they are written, and left unchanged when the outcome arrives.',
			link: 'About the archive',
		},
		about: {
			eyebrow: 'About the notes',
			title: 'Writing is how I refuse to quietly revise the record.',
			paragraphs: [
				'This is a personal archive of dated investment views. No minute-by-minute commentary. No old call passed off as foresight. Before the market can settle the argument, I write down the evidence, the assumptions and the ways I might be wrong.',
				'The first series collects four letters from January to August 2022. They begin with “the wind is rising before the storm” as the Fed tightened, and end with a suspicion that the summer’s rally was only a bear-market rally. Read together, they are less a forecast than a record of how one framework met new information.',
				'The letters are preserved on the date they were written, mistakes included. The market is the final judge. Time is the better editor.',
			],
			principlesEyebrow: 'Three habits',
			principles: [
				{ number: '01', title: 'Write before the outcome', body: 'A conviction without a timestamp can be rewritten. I date my views and keep the receipts.' },
				{ number: '02', title: 'Liquidity leads narrative', body: 'Price can ignore a story for longer than patience allows. Liquidity is the harder constraint.' },
				{ number: '03', title: 'Let the record show error', body: 'Being early is not the same as being right. Both belong in the archive.' },
			],
			disclosureTitle: 'A small disclaimer',
			disclosure: 'These are personal notes, not investment advice or a recommendation to anyone.',
			back: 'All letters',
		},
		footer: {
			tagline: 'An archive of dated investment views.',
			note: 'Written and kept by Kertin. No investment advice.',
		},
		notFound: {
			eyebrow: '404',
			title: 'This page has left the ledger.',
			body: 'The address may have changed, or the page may never have existed.',
			back: 'Back to the notes',
		},
	},
	zh: {
		htmlLang: 'zh-CN',
		brand: 'Kertin的投资札记',
		brandSub: '关于市场、周期与判断',
		nav: { letters: '文章', series: '系列', about: '关于' },
		theme: { toDark: '切换到夜间模式', toLight: '切换到日间模式' },
		language: { label: '切换语言', zh: '中文', en: 'EN' },
		hero: {
			eyebrow: '投资观点 · 第一辑',
			titleLead: '把判断，',
			titleAccent: '写在结果之前。',
			lede: '关于流动性、周期与价格的投资札记。第一辑是 2022 年熊市途中的四封来信——当时写下，原样保留。',
			primary: '从第一封读起',
			secondary: '查看系列',
			themes: ['流动性', '周期', '价格', '信念'],
		},
		series: {
			eyebrow: '第一辑',
			count: '四封来信',
			lede: '按顺序读，是一条完整的判断；单独打开，也是一封独立的来信。没有一处被事后修改。',
		},
		letters: {
			eyebrow: '来信',
			title: '一条判断，四次落笔。',
			note: '按时间顺序编排。日期，就是判断的时间戳。',
			read: '阅读来信',
		},
		letter: {
			marked: '第',
			by: '作者 · Kertin',
			themes: '主题',
			inSeries: '本系列',
			previous: '上一封',
			next: '下一封',
			back: '全部来信',
			record: '原文原样保留。观点仅代表写作当日判断，不构成投资建议。',
		},
		method: {
			eyebrow: '写作原则',
			title: '没有时间戳的观点，最容易被事后改写。',
			body: '判断在写下时发布，在结果出现后就不再改动。市场会给出分数，但记录本身必须先诚实。',
			link: '关于这本札记',
		},
		about: {
			eyebrow: '关于',
			title: '写作，是为了不悄悄改写记录。',
			paragraphs: [
				'这里是一份按时间封存的个人投资观点档案。没有即时快讯，也没有被包装成先见之明的旧判断。在市场给出答案之前，我先把证据、假设和可能犯错的地方写下来。',
				'第一辑收录 2022 年 1 月到 8 月的四封来信。它们从美联储紧缩时的“山雨欲来风满楼”写起，到怀疑夏天那轮反弹只是熊市反弹为止。连起来看，它们更像是一个框架如何面对新信息的记录，而不是一组预言。',
				'文章按原写作日期保留，错判也在。市场是最终裁判，时间才是更好的编辑。',
			],
			principlesEyebrow: '三个习惯',
			principles: [
				{ number: '01', title: '先写，再验证', body: '没有时间戳的信念，最容易被事后改写。我记录日期，也保留证据。' },
				{ number: '02', title: '流动性先于叙事', body: '价格可以无视一个故事，比耐心更久。流动性是更硬的约束。' },
				{ number: '03', title: '让错误留在记录里', body: '判断得太早，不等于判断得对。两者都属于这份档案。' },
			],
			disclosureTitle: '一句说明',
			disclosure: '这些只是个人投资思考的记录，不构成投资建议，也不推荐任何人照做。',
			back: '全部来信',
		},
		footer: {
			tagline: '一份按时间封存的投资观点档案。',
			note: '由 Kertin 写作并保存。不构成投资建议。',
		},
		notFound: {
			eyebrow: '404',
			title: '这一页已经离开账簿。',
			body: '地址可能变了，或者它从未存在。',
			back: '回到札记',
		},
	},
} as const;

export function getCopy(locale: Locale) {
	return copy[locale];
}
