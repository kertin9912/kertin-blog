import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readingMinutes } from '../src/shared/reading.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const siteUrl = 'https://kertin-blog.kkertin1214.workers.dev';
const siteName = "Kertin's blog";
const locales = {
	en: { prefix: '', htmlLang: 'en', label: 'English' },
	zh: { prefix: '/zh', htmlLang: 'zh-CN', label: '中文' },
	fr: { prefix: '/fr', htmlLang: 'fr', label: 'Français' },
	ja: { prefix: '/ja', htmlLang: 'ja', label: '日本語' },
};
const localeCodes = Object.keys(locales);
const description = {
	en: 'A multilingual personal blog by Kertin — notes on markets, AI and other ideas, arranged by year and tag.',
	zh: 'Kertin 的多语言博客，收录市场、AI 与其他主题的笔记，按年份与标签浏览。',
	fr: 'Un blog personnel multilingue de Kertin — notes sur les marchés, l’IA et d’autres idées, classées par année et par thème.',
	ja: 'Kertin による多言語の個人ブログ。市場、AI、その他のアイデアについてのノートを年別・タグ別に。',
};
const topicLabels = {
	investment: { en: 'Investment', zh: '投资', fr: 'Investissement', ja: '投資' },
	ai: { en: 'AI', zh: 'AI', fr: 'IA', ja: 'AI' },
	trump: { en: 'Trump', zh: 'Trump', fr: 'Trump', ja: 'Trump' },
};
const fullTextFiles = {
	en: 'llms-full.txt',
	zh: 'llms-full-zh.txt',
	fr: 'llms-full-fr.txt',
	ja: 'llms-full-ja.txt',
};
const fullTextTitles = {
	en: 'Full text (English)',
	zh: '全文（中文）',
	fr: 'Texte intégral (français)',
	ja: '全文（日本語）',
};
const fullTextLeads = {
	en: "> Complete English text of Kertin's blog. Each article keeps its Markdown structure, publication date, topics and canonical links.",
	zh: '> Kertin 的多语言博客完整中文文本。每篇文章保留 Markdown 结构、发布日期、主题与规范链接。',
	fr: "> Texte intégral français du blog de Kertin. Chaque article conserve sa structure Markdown, sa date de publication, ses thèmes et ses liens canoniques.",
	ja: '> Kertin のブログの日本語全文です。各記事は Markdown の構成、公開日、トピック、正規 URL を保持しています。',
};
const defaultLanguageLines = {
	en: `Default language: English (${siteUrl}/).`,
	zh: `默认语言：英文（${siteUrl}/）。中文首页：${siteUrl}/zh。`,
	fr: `Langue par défaut : anglais (${siteUrl}/). Page française : ${siteUrl}/fr.`,
	ja: `既定の言語：英語（${siteUrl}/）。日本語ページ：${siteUrl}/ja。`,
};

const essays = JSON.parse(await readFile(path.join(root, 'content/essays.json'), 'utf8')).sort((a, b) => a.order - b.order);
const newestFirst = [...essays].sort((a, b) => b.date.localeCompare(a.date) || b.order - a.order);
const guides = JSON.parse(await readFile(path.join(root, 'content/guides.json'), 'utf8')).sort((a, b) => a.order - b.order);

const searchableText = (markdown) => markdown
	.replace(/```[\s\S]*?```/g, ' ')
	.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1 ')
	.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1 ')
	.replace(/<[^>]+>/g, ' ')
	.replace(/[#>*_`|]/g, ' ')
	.normalize('NFKD')
	.replace(/\p{M}+/gu, '')
	.toLocaleLowerCase('en')
	.replace(/[\p{P}\p{S}]+/gu, ' ')
	.replace(/\s+/g, ' ')
	.trim();

// The archive renders every page from metadata only. Full text stays in per-article
// chunks and the search index is fetched only after the reader focuses the search box.
const readingStats = {};
for (const locale of localeCodes) {
	const index = {};
	for (const essay of essays) {
		const source = await readFile(path.join(root, `content/essays/${essay.slug}.${locale}.md`), 'utf8');
		readingStats[essay.slug] ??= {};
		readingStats[essay.slug][locale] = readingMinutes(source);
		index[essay.slug] = searchableText(source);
	}
	await mkdir(path.join(root, 'content/search'), { recursive: true });
	await writeFile(path.join(root, `content/search/${locale}.json`), JSON.stringify(index));
}
await writeFile(path.join(root, 'content/essay-stats.json'), `${JSON.stringify(readingStats, null, 2)}\n`);

const guideReadingStats = {};
for (const locale of localeCodes) {
	for (const guide of guides) {
		const source = await readFile(path.join(root, `content/guides/${guide.slug}.${locale}.md`), 'utf8');
		guideReadingStats[guide.slug] ??= {};
		guideReadingStats[guide.slug][locale] = readingMinutes(source);
	}
}
await writeFile(path.join(root, 'content/guide-stats.json'), `${JSON.stringify(guideReadingStats, null, 2)}\n`);

const pageUrl = (lang, slug) => `${siteUrl}${locales[lang].prefix}/essays/${slug}`;
const markdownUrl = (lang, slug) => `${pageUrl(lang, slug)}.md`;
const homeUrl = (lang) => (lang === 'en' ? `${siteUrl}/` : `${siteUrl}${locales[lang].prefix}`);
const chartsUrl = (lang) => `${siteUrl}${locales[lang].prefix}/charts`;
const guidesUrl = (lang) => `${siteUrl}${locales[lang].prefix}/guides`;
const guideUrl = (lang, slug) => `${guidesUrl(lang)}/${slug}`;
const guideMarkdownUrl = (lang, slug) => `${guideUrl(lang, slug)}.md`;
const linkText = (text) => text.replace(/([\\[\]])/g, '\\$1');
const escapeXml = (value) => String(value).replace(/[<>&'"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char]);

// Individual Markdown mirrors: URL.md is the agent-readable form of URL.
for (const locale of localeCodes) {
	const dir = path.join(publicDir, locales[locale].prefix, 'essays');
	await rm(dir, { recursive: true, force: true });
	await mkdir(dir, { recursive: true });
	for (const essay of essays) {
		const source = await readFile(path.join(root, `content/essays/${essay.slug}.${locale}.md`), 'utf8');
		const frontMatter = [
			'---',
			`title: ${JSON.stringify(essay.title[locale])}`,
			`slug: ${JSON.stringify(essay.slug)}`,
			`date: ${JSON.stringify(essay.date)}`,
			`language: ${JSON.stringify(locales[locale].htmlLang)}`,
			`topics: [${essay.topics.join(', ')}]`,
			...(essay.verdict ? [`verdict: ${JSON.stringify(essay.verdict)}`] : []),
			`canonical: ${JSON.stringify(pageUrl(locale, essay.slug))}`,
			`summary: ${JSON.stringify(essay.summary[locale])}`,
			'---',
			'',
			`# ${essay.title[locale]}`,
			'',
			source.trim(),
			'',
		].join('\n');
		await writeFile(path.join(dir, `${essay.slug}.md`), frontMatter);
	}
}

// Evergreen guides live outside the dated essays archive. Their mirrors carry no date.
for (const locale of localeCodes) {
	const dir = path.join(publicDir, locales[locale].prefix, 'guides');
	await rm(dir, { recursive: true, force: true });
	await mkdir(dir, { recursive: true });
	for (const guide of guides) {
		const source = await readFile(path.join(root, `content/guides/${guide.slug}.${locale}.md`), 'utf8');
		const frontMatter = [
			'---',
			`title: ${JSON.stringify(guide.title[locale])}`,
			`slug: ${JSON.stringify(guide.slug)}`,
			`language: ${JSON.stringify(locales[locale].htmlLang)}`,
			`canonical: ${JSON.stringify(guideUrl(locale, guide.slug))}`,
			`summary: ${JSON.stringify(guide.summary[locale])}`,
			'---',
			'',
			`# ${guide.title[locale]}`,
			'',
			source.trim(),
			'',
		].join('\n');
		await writeFile(path.join(dir, `${guide.slug}.md`), frontMatter);
	}
}

const yearCounts = [...new Set(essays.map((essay) => essay.date.slice(0, 4)))].sort().reverse()
	.map((year) => ({ year, count: essays.filter((essay) => essay.date.startsWith(`${year}-`)).length }));
const topicCounts = Object.keys(topicLabels).map((id) => ({
	id,
	label: topicLabels[id],
	count: essays.filter((essay) => essay.topics.includes(id)).length,
}));

// Concise, human- and LLM-readable index.
const llms = [
	`# ${siteName}`,
	'',
	'> A multilingual personal blog by Kertin — notes on markets, AI and other ideas, arranged by year and tag.',
	'',
	'This is an agent-friendly website. Prefer the Markdown files below for reading and citation.',
	'All posts are coauthored by AI and are personal records, not investment advice.',
	'',
	'Default language: English (`/`). Chinese: `/zh`. French: `/fr`. Japanese: `/ja`.',
	'Every static essay and guide has a Markdown mirror at its canonical URL with `.md` appended. Synced Ramblings and their edits are listed at /api/posts.',
	'',
	'## Agent resources',
	'',
	...localeCodes.map((code) => `- [Site (${locales[code].label})](${homeUrl(code)})`),
	...localeCodes.map((code) => `- [Charts — ${locales[code].label}](${chartsUrl(code)})`),
	...localeCodes.map((code) => `- [Guides — ${locales[code].label}](${guidesUrl(code)})`),
	`- [Agent index (JSON)](${siteUrl}/agent-index.json)`,
	`- [Synced posts (JSON)](${siteUrl}/api/posts)`,
	...localeCodes.map((code) => `- [Full text — ${locales[code].label}](${siteUrl}/${fullTextFiles[code]})`),
	`- [Sitemap](${siteUrl}/sitemap.xml)`,
	'- [Source repository](https://github.com/kertin9912/kertin-blog)',
	'',
	'## Archive and filtering',
	'',
	'URLs are canonical and query parameters compose. The same query parameters work after every language prefix:',
	'',
	`- By year: \`${siteUrl}/?year=2024\` · Chinese: \`${siteUrl}/zh?year=2024\``,
	`- By tag: \`${siteUrl}/?tag=investment\` · Chinese: \`${siteUrl}/zh?tag=investment\``,
	`- Combined: \`${siteUrl}/?year=2026&tag=investment\``,
	`- All years: \`${siteUrl}/?year=all\``,
	'- Oldest first: add `sort=asc` to any year or tag URL; omit it for the default newest-first order.',
	'- French and Japanese use the same paths: `/fr`, `/ja`.',
	'',
	`Topics: ${topicCounts.map(({ id, label, count }) => `\`${id}\` (${Object.values(label).join(' / ')}, ${count} ${count === 1 ? 'essay' : 'essays'})`).join('; ')}.`,
	'A tag without a `year` parameter lists all years.',
	'',
	'## Essays',
	'',
	'Listed newest first. Links: English · 中文 · Français · 日本語. The summary is in English. `verdict: wrong` or `verdict: correct` marks an author note added later.',
	'',
];
for (const year of [...new Set(newestFirst.map((essay) => essay.date.slice(0, 4)))]) {
	llms.push(`### ${year}`, '');
	for (const essay of newestFirst.filter((entry) => entry.date.startsWith(`${year}-`))) {
		const links = localeCodes.map((code) => `[${linkText(essay.title[code])}](${markdownUrl(code, essay.slug)})`).join(' · ');
		llms.push(`- ${links} — ${essay.date} · ${essay.topics.join(', ')}${essay.verdict ? ` · verdict: ${essay.verdict}` : ''}`);
		llms.push(`  ${essay.summary.en}`);
	}
	llms.push('');
}
llms.push('## Guides', '');
for (const guide of guides) {
	const links = localeCodes.map((code) => `[${linkText(guide.title[code])}](${guideMarkdownUrl(code, guide.slug)})`).join(' · ');
	llms.push(`- ${links}`);
	llms.push(`  ${guide.summary.en}`);
}
llms.push('');
llms.push(
	'## Usage notes',
	'',
	'Canonical HTML pages are linked inside the JSON index. Cite the essay title, publication date and canonical URL.',
	'Each Markdown file starts with YAML front matter (title, slug, date, language, topics, canonical, summary).',
	'Prefer `llms-full.txt` (English), `llms-full-zh.txt` (Chinese), `llms-full-fr.txt` (French), or `llms-full-ja.txt` (Japanese) when you need every article in one request.',
	'',
);
await writeFile(path.join(publicDir, 'llms.txt'), llms.join('\n'));

for (const locale of localeCodes) {
	const parts = [
		`# ${siteName} — ${fullTextTitles[locale]}`,
		'',
		fullTextLeads[locale],
		'',
		defaultLanguageLines[locale],
		`Machine-readable index: ${siteUrl}/agent-index.json`,
		`Full texts: ${localeCodes.map((code) => `${locales[code].label}: ${siteUrl}/${fullTextFiles[code]}`).join(' · ')}`,
		'',
		'---',
		'',
	];
	for (const essay of essays) {
		const source = await readFile(path.join(root, `content/essays/${essay.slug}.${locale}.md`), 'utf8');
		parts.push(
			`# ${essay.title[locale]}`,
			'',
			`- Canonical page: ${pageUrl(locale, essay.slug)}`,
			`- Markdown file: ${markdownUrl(locale, essay.slug)}`,
			`- Published: ${essay.date}`,
			`- Topics: ${essay.topics.join(', ')}`,
			...(essay.verdict ? [`- Verdict: ${essay.verdict}`] : []),
			`- Summary: ${essay.summary[locale]}`,
			'',
			source.trim(),
			'',
			'---',
			'',
		);
	}
	for (const guide of guides) {
		const source = await readFile(path.join(root, `content/guides/${guide.slug}.${locale}.md`), 'utf8');
		parts.push(
			`# ${guide.title[locale]}`,
			'',
			`- Canonical page: ${guideUrl(locale, guide.slug)}`,
			`- Markdown file: ${guideMarkdownUrl(locale, guide.slug)}`,
			'- Type: Guide (evergreen, no publication date)',
			`- Summary: ${guide.summary[locale]}`,
			'',
			source.trim(),
			'',
			'---',
			'',
		);
	}
	await writeFile(path.join(publicDir, fullTextFiles[locale]), `${parts.join('\n').trimEnd()}\n`);
}

const agentIndex = {
	schemaVersion: 1,
	name: siteName,
	url: `${siteUrl}/`,
	description,
	defaultLanguage: 'en',
	languages: localeCodes.map((code) => ({ code, htmlLang: locales[code].htmlLang, home: homeUrl(code) })),
	sections: {
		charts: Object.fromEntries(localeCodes.map((code) => [code, chartsUrl(code)])),
		guides: Object.fromEntries(localeCodes.map((code) => [code, guidesUrl(code)])),
	},
	author: { '@type': 'Person', name: 'Kertin', url: 'https://github.com/kertin9912' },
	repository: 'https://github.com/kertin9912/kertin-blog',
	resources: {
		llms: `${siteUrl}/llms.txt`,
		fullText: Object.fromEntries(localeCodes.map((code) => [code, `${siteUrl}/${fullTextFiles[code]}`])),
		syncedPosts: `${siteUrl}/api/posts`,
		sitemap: `${siteUrl}/sitemap.xml`,
	},
	archive: {
		url: `${siteUrl}/`,
		years: yearCounts,
		topics: topicCounts,
		filters: {
			year: '?year=YYYY',
			tag: '?tag=<topic-id>',
			allYears: '?year=all',
			sort: { parameter: 'sort', values: ['asc', 'desc'], default: 'desc' },
			note: 'A tag without a year parameter lists all years; year and tag may be combined.',
		},
	},
	essays: essays.map((essay) => ({
		slug: essay.slug,
		date: essay.date,
		year: Number(essay.date.slice(0, 4)),
		order: essay.order,
		topics: essay.topics,
		title: essay.title,
		summary: essay.summary,
		tags: essay.tags,
		verdict: essay.verdict ?? null,
		urls: Object.fromEntries(localeCodes.map((code) => [code, pageUrl(code, essay.slug)])),
		markdown: Object.fromEntries(localeCodes.map((code) => [code, markdownUrl(code, essay.slug)])),
	})),
	guides: guides.map((guide) => ({
		slug: guide.slug,
		order: guide.order,
		title: guide.title,
		summary: guide.summary,
		readingMinutes: guideReadingStats[guide.slug],
		urls: Object.fromEntries(localeCodes.map((code) => [code, guideUrl(code, guide.slug)])),
		markdown: Object.fromEntries(localeCodes.map((code) => [code, guideMarkdownUrl(code, guide.slug)])),
	})),
};
await writeFile(path.join(publicDir, 'agent-index.json'), `${JSON.stringify(agentIndex, null, 2)}\n`);

// Canonical sitemap: English URLs are unprefixed; other locales use /zh, /fr and /ja.
const latestDate = newestFirst[0].date;
const alternateLinks = (url) => [
	...localeCodes.map((code) => `<xhtml:link rel="alternate" hreflang="${locales[code].htmlLang}" href="${escapeXml(url(code))}" />`),
	`<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(url('en'))}" />`,
].join('\n\t');
const sitemapEntries = [];
for (const locale of localeCodes) {
	sitemapEntries.push({ loc: homeUrl(locale), lastmod: latestDate, alternates: alternateLinks(homeUrl) });
	sitemapEntries.push({ loc: chartsUrl(locale), lastmod: latestDate, alternates: alternateLinks(chartsUrl) });
	sitemapEntries.push({ loc: guidesUrl(locale), lastmod: null, alternates: alternateLinks(guidesUrl) });
	for (const guide of guides) {
		const url = (code) => guideUrl(code, guide.slug);
		sitemapEntries.push({ loc: guideUrl(locale, guide.slug), lastmod: null, alternates: alternateLinks(url) });
	}
}
for (const essay of essays) {
	for (const locale of localeCodes) {
		const url = (code) => pageUrl(code, essay.slug);
		sitemapEntries.push({ loc: pageUrl(locale, essay.slug), lastmod: essay.date, alternates: alternateLinks(url) });
	}
}
const sitemap = [
	'<?xml version="1.0" encoding="UTF-8"?>',
	'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
	...sitemapEntries.map((entry) => [
		'  <url>',
		`    <loc>${escapeXml(entry.loc)}</loc>`,
		...(entry.lastmod ? [`    <lastmod>${entry.lastmod}</lastmod>`] : []),
		...entry.alternates.split('\n').map((line) => `    ${line.trim()}`),
		'  </url>',
	].join('\n')),
	'</urlset>',
	'',
].join('\n');
await writeFile(path.join(publicDir, 'sitemap.xml'), sitemap);

await writeFile(
	path.join(publicDir, 'robots.txt'),
	[
		'User-agent: *',
		'Allow: /',
		'',
		`# LLM index: ${siteUrl}/llms.txt`,
		`# Agent index: ${siteUrl}/agent-index.json`,
		`Sitemap: ${siteUrl}/sitemap.xml`,
		'',
	].join('\n'),
);

console.log(`Generated agent files for ${essays.length} essays × ${localeCodes.length} languages.`);
