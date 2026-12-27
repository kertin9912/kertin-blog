import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const siteUrl = 'https://kertin-blog.kkertin1214.workers.dev';
const siteName = "Kertin's blog";
const description = {
	en: 'A bilingual personal blog by Kertin — notes on markets, AI and other ideas, arranged by year and tag.',
	zh: 'Kertin 的双语博客，收录市场、AI 与其他主题的笔记，按年份与标签浏览。',
};
const topicLabels = {
	investment: { en: 'Investment', zh: '投资' },
	ai: { en: 'AI', zh: 'AI' },
};

const essays = JSON.parse(await readFile(path.join(root, 'content/essays.json'), 'utf8')).sort((a, b) => a.order - b.order);
const newestFirst = [...essays].sort((a, b) => b.date.localeCompare(a.date) || b.order - a.order);

const pageUrl = (lang, slug) => (lang === 'zh' ? `${siteUrl}/zh/essays/${slug}` : `${siteUrl}/essays/${slug}`);
const markdownUrl = (lang, slug) => (lang === 'zh' ? `${siteUrl}/zh/essays/${slug}.md` : `${siteUrl}/essays/${slug}.md`);
const homeUrl = (lang) => (lang === 'zh' ? `${siteUrl}/zh` : `${siteUrl}/`);
const linkText = (text) => text.replace(/([\\[\]])/g, '\\$1');

const escapeXml = (value) => String(value).replace(/[<>&'"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char]);

// Individual Markdown mirrors: URL.md is the agent-readable form of URL.
const markdownDirs = {
	en: path.join(publicDir, 'essays'),
	zh: path.join(publicDir, 'zh/essays'),
};
for (const dir of Object.values(markdownDirs)) {
	await rm(dir, { recursive: true, force: true });
	await mkdir(dir, { recursive: true });
}

for (const essay of essays) {
	for (const locale of ['en', 'zh']) {
		const source = await readFile(path.join(root, `content/essays/${essay.slug}.${locale}.md`), 'utf8');
		const frontMatter = [
			'---',
			`title: ${JSON.stringify(essay.title[locale])}`,
			`slug: ${JSON.stringify(essay.slug)}`,
			`date: ${JSON.stringify(essay.date)}`,
			`language: ${JSON.stringify(locale === 'zh' ? 'zh-CN' : 'en')}`,
			`topics: [${essay.topics.join(', ')}]`,
			`canonical: ${JSON.stringify(pageUrl(locale, essay.slug))}`,
			`summary: ${JSON.stringify(essay.summary[locale])}`,
			'---',
			'',
			`# ${essay.title[locale]}`,
			'',
			source.trim(),
			'',
		].join('\n');
		await writeFile(path.join(markdownDirs[locale], `${essay.slug}.md`), frontMatter);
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
	'> A bilingual personal blog by Kertin — notes on markets, AI and other ideas, arranged by year and tag.',
	'',
	'This is an agent-friendly website. Prefer the Markdown files below for reading and citation.',
	'',
	'Default language: English (`/`). Chinese: `/zh`.',
	'Every essay has a Markdown mirror at its canonical URL with `.md` appended.',
	'',
	'## Agent resources',
	'',
	`- [Site (English)](${siteUrl}/)`,
	`- [Site (中文)](${siteUrl}/zh)`,
	`- [Agent index (JSON)](${siteUrl}/agent-index.json)`,
	`- [Full text — English](${siteUrl}/llms-full.txt)`,
	`- [Full text — 中文](${siteUrl}/llms-full-zh.txt)`,
	`- [Sitemap](${siteUrl}/sitemap.xml)`,
	'- [Source repository](https://github.com/kertin9912/kertin-blog)',
	'',
	'## Archive and filtering',
	'',
	'URLs are canonical and query parameters compose:',
	'',
	`- By year: \`${siteUrl}/?year=2024\` · Chinese: \`${siteUrl}/zh?year=2024\``,
	`- By tag: \`${siteUrl}/?tag=investment\` · Chinese: \`${siteUrl}/zh?tag=investment\``,
	`- Combined: \`${siteUrl}/?year=2026&tag=investment\``,
	`- All years: \`${siteUrl}/?year=all\``,
	'- Newest first: add `sort=desc` to any year or tag URL; omit it for the default oldest-first order.',
	'',
	`Topics: ${topicCounts.map(({ id, label, count }) => `\`${id}\` (${label.en} / ${label.zh}, ${count} ${count === 1 ? 'essay' : 'essays'})`).join('; ')}.`,
	'A tag without a `year` parameter lists all years.',
	'',
	'## Essays',
	'',
	'Listed newest first. The second link is the Chinese translation.',
	'',
];
for (const year of [...new Set(newestFirst.map((essay) => essay.date.slice(0, 4)))]) {
	llms.push(`### ${year}`, '');
	for (const essay of newestFirst.filter((entry) => entry.date.startsWith(`${year}-`))) {
		llms.push(`- [${linkText(essay.title.en)}](${markdownUrl('en', essay.slug)}) · [${linkText(essay.title.zh)}](${markdownUrl('zh', essay.slug)}) — ${essay.date} · ${essay.topics.join(', ')}`);
		llms.push(`  ${essay.summary.en}`);
	}
	llms.push('');
}
llms.push(
	'## Usage notes',
	'',
	'Canonical HTML pages are linked inside the JSON index. Cite the essay title, publication date and canonical URL.',
	'Each Markdown file starts with YAML front matter (title, slug, date, language, topics, canonical, summary).',
	'Prefer `llms-full.txt` (English) or `llms-full-zh.txt` (Chinese) when you need every article in one request.',
	'',
);
await writeFile(path.join(publicDir, 'llms.txt'), llms.join('\n'));

for (const locale of ['en', 'zh']) {
	const isZh = locale === 'zh';
	const parts = [
		`# ${siteName} — ${isZh ? '全文（中文）' : 'Full text (English)'}`,
		'',
		isZh
			? '> Kertin 的双语博客完整中文文本。每篇文章保留 Markdown 结构、发布日期、主题与规范链接。'
			: '> Complete English text of Kertin\'s blog. Each article keeps its Markdown structure, publication date, topics and canonical links.',
		'',
		`Default language: English (${siteUrl}/). 中文首页: ${siteUrl}/zh.`,
		`Machine-readable index: ${siteUrl}/agent-index.json`,
		isZh ? `English full text: ${siteUrl}/llms-full.txt` : `Chinese full text: ${siteUrl}/llms-full-zh.txt`,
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
			`- Summary: ${essay.summary[locale]}`,
			'',
			source.trim(),
			'',
			'---',
			'',
		);
	}
	await writeFile(path.join(publicDir, isZh ? 'llms-full-zh.txt' : 'llms-full.txt'), `${parts.join('\n').trimEnd()}\n`);
}

const agentIndex = {
	schemaVersion: 1,
	name: siteName,
	url: `${siteUrl}/`,
	description,
	defaultLanguage: 'en',
	languages: [
		{ code: 'en', htmlLang: 'en', home: `${siteUrl}/` },
		{ code: 'zh', htmlLang: 'zh-CN', home: `${siteUrl}/zh` },
	],
	author: { '@type': 'Person', name: 'Kertin', url: 'https://github.com/kertin9912' },
	repository: 'https://github.com/kertin9912/kertin-blog',
	resources: {
		llms: `${siteUrl}/llms.txt`,
		fullText: { en: `${siteUrl}/llms-full.txt`, zh: `${siteUrl}/llms-full-zh.txt` },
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
			sort: { parameter: 'sort', values: ['asc', 'desc'], default: 'asc' },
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
		urls: { en: pageUrl('en', essay.slug), zh: pageUrl('zh', essay.slug) },
		markdown: { en: markdownUrl('en', essay.slug), zh: markdownUrl('zh', essay.slug) },
	})),
};
await writeFile(path.join(publicDir, 'agent-index.json'), `${JSON.stringify(agentIndex, null, 2)}\n`);

// Canonical sitemap: English URLs are unprefixed; Chinese URLs live under /zh.
const latestDate = newestFirst[0].date;
const alternateLinks = (slug) => [
	`<xhtml:link rel="alternate" hreflang="en" href="${escapeXml(slug ? pageUrl('en', slug) : `${siteUrl}/`)}" />`,
	`<xhtml:link rel="alternate" hreflang="zh-CN" href="${escapeXml(slug ? pageUrl('zh', slug) : `${siteUrl}/zh`)}" />`,
	`<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(slug ? pageUrl('en', slug) : `${siteUrl}/`)}" />`,
].join('\n\t');
const sitemapEntries = [];
for (const locale of ['en', 'zh']) {
	sitemapEntries.push({ loc: slugHome(locale), lastmod: latestDate, alternates: false });
}
for (const essay of essays) {
	for (const locale of ['en', 'zh']) {
		sitemapEntries.push({ loc: pageUrl(locale, essay.slug), lastmod: essay.date, alternates: essay.slug });
	}
}
function slugHome(locale) {
	return locale === 'zh' ? `${siteUrl}/zh` : `${siteUrl}/`;
}
const sitemap = [
	'<?xml version="1.0" encoding="UTF-8"?>',
	'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
	...sitemapEntries.map((entry) => [
		'  <url>',
		`    <loc>${escapeXml(entry.loc)}</loc>`,
		`    <lastmod>${entry.lastmod}</lastmod>`,
		...alternateLinks(entry.alternates).split('\n').map((line) => `    ${line.trim()}`),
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

console.log(`Generated agent files for ${essays.length} essays.`);
