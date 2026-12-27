import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { essays } from '../src/client/content';

const read = (name: string) => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');

describe('agent-friendly site files', () => {
	it('publishes an llms index with Markdown links in both languages', () => {
		const llms = read('llms.txt');
		expect(llms).toContain("# Kertin's blog");
		expect(llms).toContain('Default language: English');
		expect(llms).toContain('`ai` (AI / AI, 1 essay)');
		expect(llms).toContain('?year=2024');
		expect(llms).toContain('?tag=investment');
		expect(llms).toContain('sort=desc');

		for (const essay of essays) {
			expect(llms).toContain(`/essays/${essay.slug}.md`);
			expect(llms).toContain(`/zh/essays/${essay.slug}.md`);
			const en = read(`essays/${essay.slug}.md`);
			const zh = read(`zh/essays/${essay.slug}.md`);
			expect(en).toContain(`# ${essay.title.en}`);
			expect(zh).toContain(`# ${essay.title.zh}`);
			expect(en).toContain(`canonical: "https://kertin-blog.kkertin1214.workers.dev/essays/${essay.slug}"`);
			expect(zh).toContain(`canonical: "https://kertin-blog.kkertin1214.workers.dev/zh/essays/${essay.slug}"`);
		}
	});

	it('publishes full text for both languages', () => {
		const en = read('llms-full.txt');
		const zh = read('llms-full-zh.txt');
		expect(en).toContain('Kertin\'s blog — Full text (English)');
		expect(zh).toContain('Kertin\'s blog — 全文（中文）');
		for (const essay of essays) {
			expect(en).toContain(essay.title.en);
			expect(zh).toContain(essay.title.zh);
		}
	});

	it('publishes a machine-readable index with canonical language URLs', () => {
		const index = JSON.parse(read('agent-index.json'));
		expect(index.defaultLanguage).toBe('en');
		expect(index.languages).toEqual([
			{ code: 'en', htmlLang: 'en', home: 'https://kertin-blog.kkertin1214.workers.dev/' },
			{ code: 'zh', htmlLang: 'zh-CN', home: 'https://kertin-blog.kkertin1214.workers.dev/zh' },
		]);
		expect(index.essays).toHaveLength(17);
		expect(index.archive.topics).toEqual([
			{ id: 'investment', label: { en: 'Investment', zh: '投资' }, count: 16 },
			{ id: 'ai', label: { en: 'AI', zh: 'AI' }, count: 1 },
		]);
		expect(index.archive.filters.sort).toEqual({ parameter: 'sort', values: ['asc', 'desc'], default: 'asc' });
		const first = index.essays[0];
		expect(first.urls.en).toBe('https://kertin-blog.kkertin1214.workers.dev/essays/before-the-storm');
		expect(first.urls.zh).toBe('https://kertin-blog.kkertin1214.workers.dev/zh/essays/before-the-storm');
		expect(first.markdown.en).toBe('https://kertin-blog.kkertin1214.workers.dev/essays/before-the-storm.md');
	});

	it('lists canonical English and Chinese pages and advertises the LLM index', () => {
		const sitemap = read('sitemap.xml');
		expect(sitemap).toContain('<loc>https://kertin-blog.kkertin1214.workers.dev/</loc>');
		expect(sitemap).toContain('<loc>https://kertin-blog.kkertin1214.workers.dev/zh</loc>');
		for (const essay of essays) {
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev/essays/${essay.slug}</loc>`);
			expect(sitemap).toContain(`<loc>https://kertin-blog.kkertin1214.workers.dev/zh/essays/${essay.slug}</loc>`);
		}
		expect(sitemap.match(/<url>/g)).toHaveLength(36);
		expect(sitemap).not.toContain('hreflang="en" href="https://kertin-blog.kkertin1214.workers.dev/en');
		expect(read('robots.txt')).toContain('Sitemap: https://kertin-blog.kkertin1214.workers.dev/sitemap.xml');
		expect(read('robots.txt')).toContain('/llms.txt');
	});
});
