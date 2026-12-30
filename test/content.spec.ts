import { describe, expect, it } from 'vitest';
import { ESSAY_TOPICS, essayNeighbours, essays, findEssay, mergeEssayLists, type Essay } from '../src/client/content';
import { essays as catalogEssays } from '../src/client/content/catalog';
import { LOCALES } from '../src/client/lib/locale';

describe("Kertin's blog content", () => {
	it('publishes all thirty-three posts in chronological order', () => {
		expect(essays.map((essay) => essay.slug)).toEqual([
			'before-the-storm', 'fed-put-and-the-fsdc-put', 'tsunami-incoming-dont-fight-the-fed', 'the-keyword-is-wti', 'maybe-the-top-of-a-bmr',
			'no-capitulation-yet-hold-fire', 'market-is-still-in-lalaland', 'equity-valuation',
			'when-will-the-us-enter-a-recession',
			'2023-market-review', 'this-is-not-2000', 'us-etf-issuers', '2024-market-review', '2022-bear-market-review', 'after-the-capitulation',
			'two-investment-principles',
			'tsm-q2-results-guidance-and-capex', 'google-26q2-search-cloud-and-capex', 'ai-capex-and-tech-buybacks',
			'amzn-26q2-aws-accelerates', 'msft-fy26-q4-azure-accelerates', 'sndk-q4-growth-deceleration', 'nvda-q2-fy2027-results',
			'powell-and-warsh-two-fed-chairs', 'the-great-ai-stock-massacre', 'either-everyone-is-wrong', 'nvda-is-nasdaq', 'the-ai-bear-case', 'tenfold-maybe-twenty',
			'hormuz-strait-oil-shock-and-2027-surplus', 'ai-milestones-2026', 'trump-2-0', 'nasdaq-2026-recap',
		]);
		expect(essays.map((essay) => essay.date)).toEqual([
			'2022-01-25', '2022-03-17', '2022-03-20', '2022-06-01', '2022-08-12', '2022-09-24', '2023-05-11', '2023-06-01',
			'2023-11-26',
			'2023-12-31', '2024-08-15', '2024-08-20', '2024-12-31', '2025-02-23', '2025-04-06',
			'2026-01-08',
			'2026-07-16', '2026-07-23', '2026-07-27', '2026-07-30', '2026-07-30', '2026-08-06', '2026-08-27',
			'2026-11-01', '2026-11-07', '2026-11-11', '2026-11-13', '2026-11-21', '2026-11-22',
			'2026-12-01', '2026-12-27', '2026-12-28', '2026-12-31',
		]);
	});

	it('keeps lightweight catalog reading times in sync without bundling article bodies', () => {
		expect(catalogEssays).toHaveLength(33);
		for (const essay of essays) {
			const meta = catalogEssays.find((entry) => entry.slug === essay.slug);
			expect(meta?.readingMinutes).toEqual(essay.readingMinutes);
			expect(meta?.content).toBeUndefined();
		}
	});

	it('has complete, non-empty copy in all four languages', () => {
		for (const essay of essays) {
			expect(Object.keys(essay.title).sort()).toEqual([...LOCALES].sort());
			expect(Object.keys(essay.content).sort()).toEqual([...LOCALES].sort());
			for (const locale of LOCALES) {
				expect(essay.title[locale].trim().length).toBeGreaterThan(0);
				expect(essay.summary[locale].trim().length).toBeGreaterThan(20);
				expect(essay.tags[locale].length).toBeGreaterThan(1);
				expect(essay.content[locale].trim().length).toBeGreaterThan(100);
				expect(essay.readingMinutes[locale]).toBeGreaterThan(0);
			}
		}
	});

	it('keeps the source figures and follow-up links with the letters', () => {
		const first = findEssay('before-the-storm');
		expect(first?.content.zh).toContain('/charts/vgt-2022-01-25.png');
		expect(first?.content.zh).not.toContain('/charts/csi-liquor-2022-01-25.png');
		expect(first?.content.en).not.toContain('/charts/csi-healthcare-2022-01-25.png');
		expect(findEssay('maybe-the-top-of-a-bmr')?.content.zh).toContain('/charts/fed-probabilities-2022-08-12.png');
	});

	it('keeps the new ETF research as structured tables', () => {
		const etf = findEssay('us-etf-issuers');
		expect(etf?.content.en).toContain('| IVV | S&P 500 | 0.03% | $508.9bn |');
		expect(etf?.content.zh).toContain('## Vanguard');
		expect(etf?.content.en).toContain('## State Street · SPDR');
	});

	it('includes the three new 2022–2023 market letters and their charts in every language', () => {
		const additions = [
			['tsunami-incoming-dont-fight-the-fed', '2022-03-20', 0],
			['no-capitulation-yet-hold-fire', '2022-09-24', 1],
			['market-is-still-in-lalaland', '2023-05-11', 5],
		] as const;
		for (const [slug, date, imageCount] of additions) {
			const essay = findEssay(slug);
			expect(essay?.date).toBe(date);
			for (const locale of LOCALES) {
				expect(essay?.content[locale].match(/!\[/g) ?? []).toHaveLength(imageCount);
			}
		}
		expect(findEssay('tsunami-incoming-dont-fight-the-fed')?.content.en).not.toContain('Kweichow Moutai');
		expect(findEssay('tsunami-incoming-dont-fight-the-fed')?.content.en).not.toContain('| CNT |');
		expect(findEssay('no-capitulation-yet-hold-fire')?.content.zh).toContain('/charts/fed-probabilities-2022-09-24.png');
		for (const slug of ['fed-funds-rate', 'fed-balance-sheet', 'reverse-repo', 'bitcoin', 'spx']) {
			expect(findEssay('market-is-still-in-lalaland')?.content.fr).toContain(`/charts/${slug}-2023-05-11.png`);
		}
	});

	it('keeps the removed bear-market banner and leveraged-ETF promise out of the 2022 review', () => {
		const review = findEssay('2022-bear-market-review');
		expect(review?.summary.zh).toBe('2022 年的熊市教会我的事：真正有动物精神的公司，会在废墟里重新站起来。');
		for (const locale of LOCALES) {
			expect(review?.summary[locale].toLowerCase()).not.toMatch(/leveraged|effet de levier|レバレッジ|杠杆/);
			expect(review?.content[locale]).not.toMatch(/Never miss a bear market|Ne manquez jamais|永远不要错过|弱気相場を決して/);
			expect(review?.content[locale]).not.toMatch(/ETFs save the world|L’ETF sauve le monde|Les ETF sauvent le monde|ETF 拯救世界|ETFが世界を救う/);
		}
		expect(review?.content.en).toContain('**Leveraged long ETFs**');
		expect(review?.content.zh).toContain('**杠杆做多 ETF**');
	});

	it('keeps the removed China calls and personal rotation passage out of the 2024 review', () => {
		const review = findEssay('2024-market-review');
		expect(review?.content.zh).not.toContain('中国经济面临大麻烦');
		expect(review?.content.zh).not.toContain('中证流通指数 4200 点');
		expect(review?.content.zh).not.toContain('个人操作方面');
		expect(review?.content.zh).toContain('美国经济继续稳健增长，美股涨势不减。');
		expect(review?.content.zh).toContain('对 2025 年年终点位的猜测：标普 500 指数 7000 点。');
		expect(review?.content.en).toContain('My guesses for 2025 year-end levels: S&P 500 7,000.');
		for (const locale of LOCALES) {
			expect(review?.content[locale]).not.toMatch(/个人操作方面|On my own trading|Pour ce qui est de mes propres opérations|私自身の取引について/);
			expect(review?.content[locale]).not.toMatch(/China is in deep trouble|La Chine connaît de graves difficultés|中国は深刻な窮地|中国经济面临大麻烦/);
		}
	});

	it('includes the seven new 2026 earnings and AI-capex notes in four languages', () => {
		const additions = [
			['tsm-q2-results-guidance-and-capex', '2026-07-16'],
			['google-26q2-search-cloud-and-capex', '2026-07-23'],
			['ai-capex-and-tech-buybacks', '2026-07-27'],
			['amzn-26q2-aws-accelerates', '2026-07-30'],
			['msft-fy26-q4-azure-accelerates', '2026-07-30'],
			['sndk-q4-growth-deceleration', '2026-08-06'],
			['nvda-q2-fy2027-results', '2026-08-27'],
		] as const;
		for (const [slug, date] of additions) {
			const essay = findEssay(slug);
			expect(essay?.date).toBe(date);
			expect(essay?.topics).toEqual(['investment']);
			for (const locale of LOCALES) {
				expect(essay?.content[locale]).toContain('## ');
				expect(essay?.title[locale].trim().length).toBeGreaterThan(4);
			}
		}
		expect(findEssay('ai-capex-and-tech-buybacks')?.content.en).toContain('| Microsoft | $30.9B');
		expect(findEssay('msft-fy26-q4-azure-accelerates')?.content.zh).toContain('| Bear |');
	});

	it('includes the NVDA Nasdaq and Trump 2.0 notes with the dedicated Trump topic', () => {
		const nvda = findEssay('nvda-is-nasdaq');
		expect(nvda?.date).toBe('2026-11-13');
		expect(nvda?.topics).toEqual(['investment']);
		const trump = findEssay('trump-2-0');
		expect(trump?.date).toBe('2026-12-28');
		expect(trump?.topics).toEqual(['trump']);
		for (const locale of LOCALES) {
			expect(nvda?.content[locale]).toContain('$NVDA');
			expect(trump?.content[locale].match(/^- /gm)).toHaveLength(24);
		}
		expect(trump?.content.zh).toContain('## 1. 经济战');
		expect(trump?.content.en).toContain('## 1. Economic Warfare');
	});

	it('starts the AI Milestones timeline with the Clawdbot-to-OpenClaw milestone in three languages', () => {
		const content = findEssay('ai-milestones-2026')?.content;
		if (!content) throw new Error('AI Milestones essay is missing');
		expect(content.en).toContain('| January 30 | Peter Steinberger officially renames Clawdbot to OpenClaw; the open-source personal AI agent goes viral |\n| February 5 |');
		expect(content.zh).toContain('| 1 月 30 日 | Peter Steinberger 正式将 Clawdbot 更名为 OpenClaw');
		expect(content.fr).toContain('| 30 janvier | Peter Steinberger renomme officiellement Clawdbot en OpenClaw');
		const nextDates = { en: 'February 5', zh: '2 月 5 日', fr: '5 février' };
		for (const locale of LOCALES) {
			expect(content[locale].indexOf('OpenClaw')).toBeLessThan(content[locale].indexOf(nextDates[locale]));
		}
	});

	it('keeps A-share and personal-position content out of every static post except the Fed Put letter', () => {
		const aShare = /\bA[ -]?shares?\b|(?<![A-Za-z])A\s?股|actions? A\b|A株|\bCSI\b|沪深\s*300|中证|上证|创业板|科创板|贵州茅台|茅台|Moutai|比亚迪|BYD|China Market|中国市场|Chinese (?:equities|stocks|market)|中国股市|A股市场/u;
		const personalPosition = /\bmy (?:own )?(?:portfolio|position|positions|holdings|account|net worth|trades?|allocation|brokerage)|I (?:am|was|have been|am now|'m) (?:all-in|long|short|fully invested|heavy in)|I (?:bought|sold|owned|hold|traded|rotated|went all-in)|all-in|net worth|brokerage account|\bbase position\b|我的?(?:仓位|持仓|投资组合|账户|净值|持股)|我个人(?:持有|仓位)|个人操作|满仓|全仓|重仓|割肉|换仓|底仓|美股账户|A 股账户|我的美股账户/i;
		for (const essay of essays) {
			if (essay.slug === 'fed-put-and-the-fsdc-put') continue;
			for (const locale of LOCALES) {
				expect(essay.content[locale], `${essay.slug}.${locale}`).not.toMatch(aShare);
				expect(essay.content[locale], `${essay.slug}.${locale}`).not.toMatch(personalPosition);
				expect(essay.summary[locale], `${essay.slug}.${locale} summary`).not.toMatch(aShare);
				expect(essay.summary[locale], `${essay.slug}.${locale} summary`).not.toMatch(personalPosition);
				expect(essay.tags[locale].join(' '), `${essay.slug}.${locale} tags`).not.toMatch(aShare);
			}
		}
		const exception = findEssay('fed-put-and-the-fsdc-put');
		expect(exception?.content.en).toContain('What broke the Chinese market:');
		expect(exception?.content.zh).toContain('中国市场下跌的原因：');
		expect(findEssay('2023-market-review')?.content.en).toContain('## China in 2024');
		expect(findEssay('2023-market-review')?.content.en).not.toContain('base position');
	});

	it('files every post under exactly one archive topic', () => {
		const counts = Object.fromEntries(ESSAY_TOPICS.map((topic) => [topic, essays.filter((essay) => essay.topics.includes(topic)).length]));
		expect(counts).toEqual({ investment: 28, ai: 1, trump: 1, valuation: 1, oil: 1, fed: 1 });
		expect(essays.every((essay) => essay.topics.length === 1)).toBe(true);
	});

	it('resolves previous and next letters at the edges', () => {
		const first = essays[0]!;
		expect(essayNeighbours(first).previous).toBeNull();
		expect(essayNeighbours(first).next?.slug).toBe('fed-put-and-the-fsdc-put');
		const last = essays[essays.length - 1]!;
		expect(essayNeighbours(last).next).toBeNull();
		expect(findEssay('missing')).toBeUndefined();
	});

	it('keeps the new 2023-11-26 revision in sequence and marks its verdict as wrong', () => {
		const essay = findEssay('when-will-the-us-enter-a-recession');
		expect(essay?.date).toBe('2023-11-26');
		expect(essay?.order).toBe(9);
		expect(essay?.verdict).toBe('wrong');
		expect(essayNeighbours(essay!).previous?.slug).toBe('equity-valuation');
		expect(essayNeighbours(essay!).next?.slug).toBe('2023-market-review');
		expect(essays.filter((entry) => entry.verdict).map((entry) => [entry.slug, entry.verdict])).toEqual([
			['market-is-still-in-lalaland', 'wrong'],
			['when-will-the-us-enter-a-recession', 'wrong'],
			['after-the-capitulation', 'correct'],
		]);
		for (const locale of LOCALES) {
			expect(essay?.content[locale]).toContain('/charts/us-yield-curve-2023-11-26.png');
			expect(essay?.content[locale]).toContain('/charts/fed-reverse-repo-2023-11-26.png');
			expect(essay?.content[locale]).toContain('/charts/excess-savings-2023-11-26.png');
		}
	});

	it('merges synced posts without dupes and places them between static neighbours', () => {
		const remote: Essay = {
			...essays[0],
			slug: 'synced-remote-test',
			date: '2027-01-02',
			order: 2_000_000_000,
			title: { ...essays[0].title, en: 'Synced from Aside' },
			gallery: [{ url: '/media/ramblings/test/pixel.png', alt: { ...essays[0].title } }],
		};
		const merged = mergeEssayLists([remote, essays[0], remote]);
		expect(merged).toHaveLength(34);
		expect(findEssay('synced-remote-test', merged)).toBe(remote);
		expect(findEssay('synced-remote-test')).toBeUndefined();
		expect(merged.some((essay) => essay.slug === 'before-the-storm')).toBe(true);
		const neighbours = essayNeighbours(remote, merged);
		expect(neighbours.previous?.slug).toBe('nasdaq-2026-recap');
		expect(neighbours.next).toBeNull();
	});

	it('lets an active Studio article override the bundled static version with the same slug', () => {
		const managed: Essay = {
			...essays[0],
			title: { ...essays[0].title, zh: '工作室新标题' },
			summary: { ...essays[0].summary, zh: '工作室新摘要' },
			managed: true,
		};
		const merged = mergeEssayLists([managed]);
		expect(merged).toHaveLength(33);
		expect(findEssay('before-the-storm', merged)?.title.zh).toBe('工作室新标题');
		expect(findEssay('before-the-storm', merged)?.managed).toBe(true);
		expect(findEssay('before-the-storm')?.title.zh).toBe('山雨欲来风满楼');
	});
});
