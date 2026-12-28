import { describe, expect, it } from 'vitest';
import { findEssay } from '../src/client/content';
import { articleMarkdownUrl, articleStructuredData } from '../src/client/lib/metadata';

describe('agent-facing page metadata', () => {
	it('points Markdown mirrors at the right locale route', () => {
		expect(articleMarkdownUrl('before-the-storm', 'en')).toBe('https://kertin-blog.kkertin1214.workers.dev/essays/before-the-storm.md');
		expect(articleMarkdownUrl('before-the-storm', 'zh')).toBe('https://kertin-blog.kkertin1214.workers.dev/zh/essays/before-the-storm.md');
		expect(articleMarkdownUrl('before-the-storm', 'fr')).toBe('https://kertin-blog.kkertin1214.workers.dev/fr/essays/before-the-storm.md');
		expect(articleMarkdownUrl('before-the-storm', 'ja')).toBe('https://kertin-blog.kkertin1214.workers.dev/ja/essays/before-the-storm.md');
	});

	it('builds a BlogPosting without duplicating language or URL', () => {
		const essay = findEssay('before-the-storm')!;
		const en = articleStructuredData(essay, 'en');
		expect(en['@type']).toBe('BlogPosting');
		expect(en.inLanguage).toBe('en');
		expect(en.url).toBe('https://kertin-blog.kkertin1214.workers.dev/essays/before-the-storm');
		expect(en.headline).toBe('Before the Storm');
		expect(en.author.name).toBe('Kertin');

		const zh = articleStructuredData(essay, 'zh');
		expect(zh.inLanguage).toBe('zh-CN');
		expect(zh.url).toBe('https://kertin-blog.kkertin1214.workers.dev/zh/essays/before-the-storm');
		expect(zh.headline).toBe('山雨欲来风满楼');

		const fr = articleStructuredData(essay, 'fr');
		expect(fr.inLanguage).toBe('fr');
		expect(fr.url).toBe('https://kertin-blog.kkertin1214.workers.dev/fr/essays/before-the-storm');
		expect(fr.headline).toBe(essay.title.fr);

		const ja = articleStructuredData(essay, 'ja');
		expect(ja.inLanguage).toBe('ja');
		expect(ja.url).toBe('https://kertin-blog.kkertin1214.workers.dev/ja/essays/before-the-storm');
		expect(ja.headline).toBe(essay.title.ja);
	});
});
