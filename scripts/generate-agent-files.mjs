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
};
const localeCodes = Object.keys(locales);
const description = {
	en: 'A multilingual personal blog by Kertin — notes on markets, AI and other ideas, arranged by year and tag.',
	zh: 'Kertin 的多语言博客，收录市场、AI 与其他主题的笔记，按年份与标签浏览。',
	fr: 'Un blog personnel multilingue de Kertin — notes sur les marchés, l’IA et d’autres idées, classées par année et par thème.',
};
const topicLabels = {
	investment: { en: 'Investment', zh: '投资', fr: 'Investissement' },
	ai: { en: 'AI', zh: 'AI', fr: 'IA' },
	trump: { en: 'Trump', zh: 'Trump', fr: 'Trump' },
	valuation: { en: 'Valuation', zh: '估值', fr: 'Valorisation' },
	oil: { en: 'Oil', zh: '原油', fr: 'Pétrole' },
	fed: { en: 'Fed', zh: 'Fed', fr: 'Fed' },
};
const fullTextFiles = {
	en: 'llms-full.txt',
	zh: 'llms-full-zh.txt',
	fr: 'llms-full-fr.txt',
};
const fullTextTitles = {
	en: 'Full text (English)',
	zh: '全文（中文）',
	fr: 'Texte intégral (français)',
};
const fullTextLeads = {
	en: "> Complete English text of Kertin's blog. Each article keeps its Markdown structure, publication date, topics and canonical links.",
	zh: '> Kertin 的多语言博客完整中文文本。每篇文章保留 Markdown 结构、发布日期、主题与规范链接。',
	fr: "> Texte intégral français du blog de Kertin. Chaque article conserve sa structure Markdown, sa date de publication, ses thèmes et ses liens canoniques.",
};
const defaultLanguageLines = {
	en: `Default language: English (${siteUrl}/).`,
	zh: `默认语言：英文（${siteUrl}/）。中文首页：${siteUrl}/zh。`,
	fr: `Langue par défaut : anglais (${siteUrl}/). Page française : ${siteUrl}/fr.`,
};

const essays = JSON.parse(await readFile(path.join(root, 'content/essays.json'), 'utf8')).sort((a, b) => a.order - b.order);
const fedSeed = JSON.parse(await readFile(path.join(root, 'src/server/fedSentimentSeed.json'), 'utf8'));
const newestFirst = [...essays].sort((a, b) => b.date.localeCompare(a.date) || b.order - a.order);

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

const pageUrl = (lang, slug) => `${siteUrl}${locales[lang].prefix}/essays/${slug}`;
const markdownUrl = (lang, slug) => `${pageUrl(lang, slug)}.md`;
const homeUrl = (lang) => (lang === 'en' ? `${siteUrl}/` : `${siteUrl}${locales[lang].prefix}`);
const marketsUrl = (lang) => `${siteUrl}${locales[lang].prefix}/markets`;
const marketsMacroUrl = (lang) => `${siteUrl}${locales[lang].prefix}/markets/macro`;
const marketsMajorCompaniesUrl = (lang) => `${siteUrl}${locales[lang].prefix}/markets/major-companies`;
const chartsUrl = (lang) => `${siteUrl}${locales[lang].prefix}/charts`;
const aboutUrl = (lang) => `${siteUrl}${locales[lang].prefix}/about`;
const fedSentimentUrl = (lang) => `${siteUrl}${locales[lang].prefix}/fed-sentiment`;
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
	'Default language: English (`/`). Chinese: `/zh`. French: `/fr`.',
	'Every static essay has a Markdown mirror at its canonical URL with `.md` appended. Synced Ramblings and their edits are listed at /api/posts.',
	'',
	'## Agent resources',
	'',
	...localeCodes.map((code) => `- [Site (${locales[code].label})](${homeUrl(code)})`),
	...localeCodes.map((code) => `- [Markets Overview — ${locales[code].label}](${marketsUrl(code)})`),
	...localeCodes.map((code) => `- [Markets Macro — ${locales[code].label}](${marketsMacroUrl(code)})`),
	...localeCodes.map((code) => `- [Major Companies — ${locales[code].label}](${marketsMajorCompaniesUrl(code)})`),
	...localeCodes.map((code) => `- [Charts — ${locales[code].label}](${chartsUrl(code)})`),
	...localeCodes.map((code) => `- [About — ${locales[code].label}](${aboutUrl(code)})`),
	...localeCodes.map((code) => `- [Fed Sentiment Agent — ${locales[code].label}](${fedSentimentUrl(code)})`),
	`- [Fed Sentiment data (JSON, English)](https://kertin-blog.kkertin1214.workers.dev/api/fed-sentiment?locale=en)`,
	`- [Agent index (JSON)](${siteUrl}/agent-index.json)`,
	`- [Synced posts (JSON)](${siteUrl}/api/posts)`,
	...localeCodes.map((code) => `- [Full text — ${locales[code].label}](${siteUrl}/${fullTextFiles[code]})`),
	`- [Agent Skills manifest (JSON)](${siteUrl}/skills/manifest.json)`,
	`- [Agent Skills install guide](${siteUrl}/skills/README.md)`,
	`- [Sitemap](${siteUrl}/sitemap.xml)`,
	'- [Source repository](https://github.com/kertin9912/kertin-blog)',
	'',
	'## Fed Sentiment Agent',
	'',
	`${siteUrl}/fed-sentiment is a source-linked 0–100 hawkish-dovish index built from public remarks by all 19 FOMC participants. Each scored appearance carries verbatim quotes, three diagnostic components, and an explanation in English, Chinese and French.`,
	'It is a current-window snapshot (not a complete archive), with official full texts/transcripts and selected media quotes. It is model-assisted editorial research, not official Fed data. JSON for each locale: `/api/fed-sentiment?locale=en|zh|fr`.',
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
	'- French uses `/fr`; Chinese uses `/zh`.',
	'',
	`Topics: ${topicCounts.map(({ id, label, count }) => `\`${id}\` (${Object.values(label).join(' / ')}, ${count} ${count === 1 ? 'essay' : 'essays'})`).join('; ')}.`,
	'A tag without a `year` parameter lists all years.',
	'',
	'## Essays',
	'',
	'Listed newest first. Links: English · 中文 · Français. The summary is in English. `verdict: wrong` or `verdict: correct` marks an author note added later.',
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
llms.push(
	'## Usage notes',
	'',
	'Canonical HTML pages are linked inside the JSON index. Cite the essay title, publication date and canonical URL.',
	'Each Markdown file starts with YAML front matter (title, slug, date, language, topics, canonical, summary).',
	'Prefer `llms-full.txt` (English), `llms-full-zh.txt` (Chinese), or `llms-full-fr.txt` (French) when you need every article in one request.',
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
		markets: Object.fromEntries(localeCodes.map((code) => [code, marketsUrl(code)])),
		marketsMacro: Object.fromEntries(localeCodes.map((code) => [code, marketsMacroUrl(code)])),
		marketsMajorCompanies: Object.fromEntries(localeCodes.map((code) => [code, marketsMajorCompaniesUrl(code)])),
		charts: Object.fromEntries(localeCodes.map((code) => [code, chartsUrl(code)])),
		about: Object.fromEntries(localeCodes.map((code) => [code, aboutUrl(code)])),
		fedSentiment: Object.fromEntries(localeCodes.map((code) => [code, fedSentimentUrl(code)])),
	},
	author: { '@type': 'Person', name: 'Kertin', url: 'https://github.com/kertin9912' },
	repository: 'https://github.com/kertin9912/kertin-blog',
	resources: {
		llms: `${siteUrl}/llms.txt`,
		fullText: Object.fromEntries(localeCodes.map((code) => [code, `${siteUrl}/${fullTextFiles[code]}`])),
		syncedPosts: `${siteUrl}/api/posts`,
		fedSentiment: `${siteUrl}/api/fed-sentiment`,
		sitemap: `${siteUrl}/sitemap.xml`,
		skills: `${siteUrl}/skills/manifest.json`,
		skillsGuide: `${siteUrl}/skills/README.md`,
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
};
await writeFile(path.join(publicDir, 'agent-index.json'), `${JSON.stringify(agentIndex, null, 2)}\n`);

// Canonical sitemap: English URLs are unprefixed; other locales use /zh and /fr.
const latestDate = newestFirst[0].date;
const fedLastmod = fedSeed.signals.at(-1)?.date ?? latestDate;
const staticPageUrls = {
	markets: marketsUrl,
	marketsMacro: marketsMacroUrl,
	marketsMajorCompanies: marketsMajorCompaniesUrl,
	charts: chartsUrl,
	about: aboutUrl,
	fedSentiment: fedSentimentUrl,
};
const alternateLinks = (slug, page) => {
	const url = (code) => (page ? staticPageUrls[page](code) : slug ? pageUrl(code, slug) : homeUrl(code));
	return [
		...localeCodes.map((code) => `<xhtml:link rel="alternate" hreflang="${locales[code].htmlLang}" href="${escapeXml(url(code))}" />`),
		`<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(url('en'))}" />`,
	].join('\n\t');
};
const sitemapEntries = [];
for (const locale of localeCodes) {
	sitemapEntries.push({ loc: homeUrl(locale), lastmod: latestDate, slug: null });
	sitemapEntries.push({ loc: marketsUrl(locale), lastmod: latestDate, slug: null, page: 'markets' });
	sitemapEntries.push({ loc: marketsMacroUrl(locale), lastmod: latestDate, slug: null, page: 'marketsMacro' });
	sitemapEntries.push({ loc: marketsMajorCompaniesUrl(locale), lastmod: latestDate, slug: null, page: 'marketsMajorCompanies' });
	sitemapEntries.push({ loc: chartsUrl(locale), lastmod: latestDate, slug: null, page: 'charts' });
	sitemapEntries.push({ loc: aboutUrl(locale), lastmod: latestDate, slug: null, page: 'about' });
	sitemapEntries.push({ loc: fedSentimentUrl(locale), lastmod: fedLastmod, slug: null, page: 'fedSentiment' });
}
for (const essay of essays) {
	for (const locale of localeCodes) {
		sitemapEntries.push({ loc: pageUrl(locale, essay.slug), lastmod: essay.date, slug: essay.slug });
	}
}
const sitemap = [
	'<?xml version="1.0" encoding="UTF-8"?>',
	'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
	...sitemapEntries.map((entry) => [
		'  <url>',
		`    <loc>${escapeXml(entry.loc)}</loc>`,
		`    <lastmod>${entry.lastmod}</lastmod>`,
		...alternateLinks(entry.slug, entry.page).split('\n').map((line) => `    ${line.trim()}`),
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
