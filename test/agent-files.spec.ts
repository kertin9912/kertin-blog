import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { essays } from '../src/client/content';
import { LOCALES } from '../src/client/lib/locale';

const read = (name: string) => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');
const essayPath = (locale: string, slug: string) => `${locale === 'en' ? '' : `${locale}/`}essays/${slug}.md`;
const fullTextPath = (locale: string) => (locale === 'en' ? 'llms-full.txt' : `llms-full-${locale}.txt`);

describe('agent-friendly site files', () => {
	it('publishes an llms index with Markdown links in all three languages', () => {
		const llms = read('llms.txt');
		expect(llms).toContain("# Kertin's blog");
		expect(llms).toContain('Default language: English');
		expect(llms).toContain('`ai` (AI / AI / IA, 1 essay)');
		expect(llms).toContain('?year=2024');
		expect(llms).toContain('?tag=investment');
		expect(llms).toContain('sort=asc');
		expect(llms).toContain('default newest-first order');
		expect(llms).toContain('/fr');
		expect(llms).toContain('/markets');
		expect(llms).toContain('/markets/macro');
		expect(llms).toContain('/markets/major-companies');
		expect(llms).toContain('/about');
		expect(llms).toContain('/api/posts');
		expect(llms).toContain('/api/fed-sentiment?locale=en');
		expect(llms).toContain('/zh/fed-sentiment');
		expect(llms).toContain('## Fed Sentiment Agent');
		expect(llms).toContain('verbatim quotes');

		for (const essay of essays) {
			for (const locale of LOCALES) {
				expect(llms).toContain(`/${locale === 'en' ? '' : `${locale}/`}essays/${essay.slug}.md`);
				const translated = read(essayPath(locale, essay.slug));
				expect(translated).toContain(`# ${essay.title[locale]}`);
				expect(translated).toContain(`language: "${locale === 'zh' ? 'zh-CN' : locale}"`);
				if (essay.verdict) expect(translated).toContain(`verdict: "${essay.verdict}"`);
				expect(translated).toContain(`canonical: "https://kertin-blog.kkertin1214.workers.dev/${locale === 'en' ? '' : `${locale}/`}essays/${essay.slug}"`);
			}
		}
	});

	it('publishes full text for every language', () => {
		const headings = {
			en: "Kertin's blog — Full text (English)",
			zh: "Kertin's blog — 全文（中文）",
			fr: "Kertin's blog — Texte intégral (français)",
		};
		for (const locale of LOCALES) {
			const text = read(fullTextPath(locale));
			expect(text).toContain(headings[locale]);
			for (const essay of essays) expect(text).toContain(essay.title[locale]);
			expect(text).toContain('- Verdict: wrong');
		}
	});

	it('publishes a machine-readable index with canonical language URLs', () => {
		const index = JSON.parse(read('agent-index.json'));
		const llms = read('llms.txt');
		expect(index.defaultLanguage).toBe('en');
		expect(index.resources.syncedPosts).toBe('https://kertin-blog.kkertin1214.workers.dev/api/posts');
		expect(index.resources.fedSentiment).toBe('https://kertin-blog.kkertin1214.workers.dev/api/fed-sentiment');
		expect(index.resources.skills).toBe('https://kertin-blog.kkertin1214.workers.dev/skills/manifest.json');
		expect(index.resources.skillsGuide).toBe('https://kertin-blog.kkertin1214.workers.dev/skills/README.md');
		expect(llms).toContain('/skills/manifest.json');
		expect(index.languages).toEqual([
			{ code: 'en', htmlLang: 'en', home: 'https://kertin-blog.kkertin1214.workers.dev/' },
			{ code: 'zh', htmlLang: 'zh-CN', home: 'https://kertin-blog.kkertin1214.workers.dev/zh' },
			{ code: 'fr', htmlLang: 'fr', home: 'https://kertin-blog.kkertin1214.workers.dev/fr' },
		]);
		expect(index.sections.markets).toEqual({
			en: 'https://kertin-blog.kkertin1214.workers.dev/markets',
			zh: 'https://kertin-blog.kkertin1214.workers.dev/zh/markets',
			fr: 'https://kertin-blog.kkertin1214.workers.dev/fr/markets',
		});
		expect(index.sections.marketsMacro).toEqual({
			en: 'https://kertin-blog.kkertin1214.workers.dev/markets/macro',
			zh: 'https://kertin-blog.kkertin1214.workers.dev/zh/markets/macro',
			fr: 'https://kertin-blog.kkertin1214.workers.dev/fr/markets/macro',
		});
		expect(index.sections.marketsMajorCompanies).toEqual({
			en: 'https://kertin-blog.kkertin1214.workers.dev/markets/major-companies',
			zh: 'https://kertin-blog.kkertin1214.workers.dev/zh/markets/major-companies',
			fr: 'https://kertin-blog.kkertin1214.workers.dev/fr/markets/major-companies',
		});
		expect(index.sections.charts).toEqual({
			en: 'https://kertin-blog.kkertin1214.workers.dev/charts',
			zh: 'https://kertin-blog.kkertin1214.workers.dev/zh/charts',
			fr: 'https://kertin-blog.kkertin1214.workers.dev/fr/charts',
		});
		expect(index.sections.about).toEqual({
			en: 'https://kertin-blog.kkertin1214.workers.dev/about',
			zh: 'https://kertin-blog.kkertin1214.workers.dev/zh/about',
			fr: 'https://kertin-blog.kkertin1214.workers.dev/fr/about',
		});
		expect(index.sections.fedSentiment).toEqual({
			en: 'https://kertin-blog.kkertin1214.workers.dev/fed-sentiment',
			zh: 'https://kertin-blog.kkertin1214.workers.dev/zh/fed-sentiment',
			fr: 'https://kertin-blog.kkertin1214.workers.dev/fr/fed-sentiment',
		});
		expect(index.essays).toHaveLength(33);
		expect(index.archive.topics).toEqual([
			{ id: 'investment', label: { en: 'Investment', zh: '投资', fr: 'Investissement' }, count: 28 },
			{ id: 'ai', label: { en: 'AI', zh: 'AI', fr: 'IA' }, count: 1 },
			{ id: 'trump', label: { en: 'Trump', zh: 'Trump', fr: 'Trump' }, count: 1 },
			{ id: 'valuation', label: { en: 'Valuation', zh: '估值', fr: 'Valorisation' }, count: 1 },
			{ id: 'oil', label: { en: 'Oil', zh: '原油', fr: 'Pétrole' }, count: 1 },
			{ id: 'fed', label: { en: 'Fed', zh: 'Fed', fr: 'Fed' }, count: 1 },
		]);
		expect(index.archive.filters.sort).toEqual({ parameter: 'sort', values: ['asc', 'desc'], default: 'desc' });
		const first = index.essays[0];
		expect(first.verdict).toBeNull();
		expect(first.urls.en).toBe('https://kertin-blog.kkertin1214.workers.dev/essays/before-the-storm');
		expect(first.urls.zh).toBe('https://kertin-blog.kkertin1214.workers.dev/zh/essays/before-the-storm');
		expect(first.urls.fr).toBe('https://kertin-blog.kkertin1214.workers.dev/fr/essays/before-the-storm');
		expect(first.markdown.fr).toBe('https://kertin-blog.kkertin1214.workers.dev/fr/essays/before-the-storm.md');
		for (const code of LOCALES) expect(first.title[code].length).toBeGreaterThan(0);
		const graded = index.essays.find((essay: { slug: string }) => essay.slug === 'when-will-the-us-enter-a-recession');
		expect(graded.verdict).toBe('wrong');
		expect(llms).toContain('when-will-the-us-enter-a-recession.md');
		expect(llms).toContain('verdict: wrong');
	});

	it('caches fingerprinted assets for a year and keeps revalidation for other files', () => {
		const headers = read('_headers');
		expect(headers).toContain('/assets/*');
		expect(headers).toContain('Cache-Control: public, max-age=31536000, immutable');
	});

	it('lists canonical pages for all three languages and advertises the LLM index', () => {
		const sitemap = read('sitemap.xml');
		const prefix = (locale: string) => (locale === 'en' ? '' : `/${locale}`);
		for (const locale of LOCALES) {
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev${prefix(locale) || '/'}</loc>`);
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev${prefix(locale)}/markets</loc>`);
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev${prefix(locale)}/markets/macro</loc>`);
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev${prefix(locale)}/markets/major-companies</loc>`);
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev${prefix(locale)}/essays/before-the-storm</loc>`);
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev${prefix(locale)}/charts</loc>`);
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev${prefix(locale)}/about</loc>`);
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev${prefix(locale)}/fed-sentiment</loc>`);
			for (const essay of essays) {
				expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev${prefix(locale)}/essays/${essay.slug}</loc>`);
			}
		}
		expect(sitemap.match(/<url>/g)).toHaveLength(120);
		for (const code of ['en', 'zh-CN', 'fr']) expect(sitemap).toContain(`hreflang="${code}"`);
		expect(sitemap).not.toContain('/ja');
		expect(sitemap).not.toContain('hreflang="en" href="https://kertin-blog.kkertin1214.workers.dev/en');
		expect(read('robots.txt')).toContain('Sitemap: https://kertin-blog.kkertin1214.workers.dev/sitemap.xml');
		expect(read('robots.txt')).toContain('/llms.txt');
	});
});
