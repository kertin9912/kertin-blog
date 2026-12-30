import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const metadata = JSON.parse(await readFile(path.join(root, 'content/essays.json'), 'utf8'));
const sourceLocale = 'zh';
const targets = ['en', 'fr'];
const entries = [];

for (const essay of [...metadata].sort((left, right) => left.order - right.order)) {
	const readBody = (locale) => readFile(path.join(root, `content/essays/${essay.slug}.${locale}.md`), 'utf8');
	const source = {
		title: essay.title[sourceLocale],
		summary: essay.summary[sourceLocale],
		tags: essay.tags[sourceLocale],
		content: await readBody(sourceLocale),
	};
	const translations = {};
	for (const locale of targets) {
		translations[locale] = {
			title: essay.title[locale],
			summary: essay.summary[locale],
			tags: essay.tags[locale],
			content: await readBody(locale),
		};
	}
	entries.push({
		slug: essay.slug,
		date: essay.date,
		order: essay.order,
		topics: essay.topics,
		...(essay.verdict ? { verdict: essay.verdict } : {}),
		gallery: essay.gallery ?? [],
		source,
		translations,
	});
}

await writeFile(path.join(root, 'src/server/studioSeed.json'), `${JSON.stringify(entries)}\n`);
console.log(`Generated Studio seed for ${entries.length} existing essays.`);
