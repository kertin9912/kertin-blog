import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadGuideBody } from '../src/client/content/bodies';
import { findGuide, guides } from '../src/client/content/guides';
import { LOCALES } from '../src/client/lib/locale';

describe('evergreen guides', () => {
	it('has one undated guide with localized metadata and reading time', () => {
		expect(guides).toHaveLength(1);
		const guide = findGuide('equity-valuation')!;
		expect(guide.order).toBe(1);
		expect('date' in guide).toBe(false);
		for (const locale of LOCALES) {
			expect(guide.title[locale].trim().length).toBeGreaterThan(20);
			expect(guide.summary[locale].trim().length).toBeGreaterThan(30);
			expect(guide.readingMinutes[locale]).toBeGreaterThanOrEqual(1);
		}
	});

	it('loads the full guide body on demand in every language', async () => {
		for (const locale of LOCALES) {
			const content = await loadGuideBody('equity-valuation', locale);
			expect(content.match(/^## /gm), locale).toHaveLength(8);
			expect(content.match(/^### /gm), locale).toHaveLength(17);
			expect(content.split('\n').filter((line) => line === '$$'), locale).toHaveLength(50);
			expect(content.match(/^\| ---/gm), locale).toHaveLength(4);
			if (locale === 'en' || locale === 'fr') {
				expect(content, locale).not.toMatch(/[\u4e00-\u9fff]/u);
				expect(content).toContain('171.67');
			}
		}
	});

	it('publishes undated Markdown mirrors with canonical URLs', () => {
		for (const locale of LOCALES) {
			const prefix = locale === 'en' ? '' : `/${locale}`;
			const file = new URL(`../public${prefix}/guides/equity-valuation.md`, import.meta.url);
			const markdown = fs.readFileSync(file, 'utf8');
			const frontMatter = markdown.match(/^---\n([\s\S]*?)\n---/)![1];
			expect(frontMatter).toContain('slug: "equity-valuation"');
			expect(frontMatter).toContain(`canonical: "https://kertin-blog.kkertin1214.workers.dev${prefix}/guides/equity-valuation"`);
			expect(frontMatter).not.toMatch(/^date:/m);
		}
	});
});
