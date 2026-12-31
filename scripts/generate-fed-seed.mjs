import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FED_ALL_PARTICIPANTS, FED_VENUES, FED_EVIDENCE_TYPES, FED_SOURCE_KINDS, FED_CONFIDENCE_LEVELS, fedScoreBand } from '../src/shared/fedSentiment.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataset = JSON.parse(await readFile(path.join(root, 'scripts/fed-sentiment/analysis.json'), 'utf8'));
const participantIds = new Set(FED_ALL_PARTICIPANTS.map((person) => person.id));
const venues = new Set(FED_VENUES);
const evidenceTypes = new Set(FED_EVIDENCE_TYPES);
const sourceKinds = new Set(FED_SOURCE_KINDS);
const confidenceLevels = new Set(FED_CONFIDENCE_LEVELS);
const errors = [];
const signals = [];
for (const entry of dataset.signals) {
	const label = entry.id ?? '(missing id)';
	if (!participantIds.has(entry.participantId)) errors.push(`${label}: unknown participant`);
	if (!/^\d{4}-\d{2}-\d{2}$/u.test(entry.date)) errors.push(`${label}: bad date`);
	if (!venues.has(entry.venue)) errors.push(`${label}: unknown venue`);
	if (!evidenceTypes.has(entry.evidence)) errors.push(`${label}: unknown evidence type`);
	if (!sourceKinds.has(entry.sourceKind)) errors.push(`${label}: unknown source kind`);
	if (!confidenceLevels.has(entry.confidence)) errors.push(`${label}: bad confidence`);
	if (!Number.isInteger(entry.score) || entry.score < 0 || entry.score > 100) errors.push(`${label}: bad score`);
	if (fedScoreBand(entry.score)) { /* valid band */ } else errors.push(`${label}: no score band`);
	if (entry.evidence === 'report' && entry.confidence === 'high') errors.push(`${label}: reports cannot be high confidence`);
	for (const field of ['inflation', 'employment', 'policyPath']) {
		const value = entry.components?.[field];
		if (!Number.isInteger(value) || value < 0 || value > 100) errors.push(`${label}: bad component ${field}`);
	}
	if (!Array.isArray(entry.quotes) || entry.quotes.length === 0) errors.push(`${label}: no quotes`);
	for (const quote of entry.quotes ?? []) {
		for (const locale of ['en', 'zh', 'fr']) if (typeof quote[locale] !== 'string' || quote[locale].trim().length < 8) errors.push(`${label}: incomplete quote translation (${locale})`);
	}
	for (const locale of ['en', 'zh', 'fr']) {
		const analysis = entry.analysis?.[locale];
		if (!analysis || typeof analysis.summary !== 'string' || typeof analysis.depth !== 'string' || analysis.summary.length < 40 || analysis.depth.length < 60) errors.push(`${label}: incomplete ${locale} analysis`);
	}
	for (const field of ['title', 'titleZh', 'titleFr', 'outlet']) if (typeof entry[field] !== 'string' || !entry[field].trim()) errors.push(`${label}: missing ${field}`);
	try { const url = new URL(entry.sourceUrl); if (url.protocol !== 'https:') errors.push(`${label}: source must be https`); } catch { errors.push(`${label}: invalid source URL`); }
	signals.push({
		id: entry.id,
		participantId: entry.participantId,
		date: entry.date,
		title: entry.title.trim(),
		titleZh: entry.titleZh.trim(),
		titleFr: entry.titleFr.trim(),
		venue: entry.venue,
		outlet: entry.outlet.trim(),
		sourceKind: entry.sourceKind,
		evidence: entry.evidence,
		sourceUrl: entry.sourceUrl,
		sourceNote: entry.sourceNote ?? null,
		score: entry.score,
		confidence: entry.confidence,
		components: { inflation: entry.components.inflation, employment: entry.components.employment, policyPath: entry.components.policyPath },
		quotes: entry.quotes.map(({ en, zh, fr }) => ({ en: en.trim(), zh: zh.trim(), fr: fr.trim() })),
		analysis: entry.analysis,
		model: entry.model ?? dataset.model ?? null,
	});
}
signals.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
if (errors.length) {
	console.error(errors.join('\n'));
	process.exit(1);
}
const fingerprint = createHash('sha256').update(JSON.stringify({ signals, reviewed: dataset.reviewed, excluded: dataset.excluded })).digest('hex').slice(0, 20);
const seed = {
	version: fingerprint,
	generatedAt: dataset.generatedAt,
	model: dataset.model,
	reviewed: dataset.reviewed,
	included: signals.length,
	excluded: dataset.excluded,
	signals,
};
await writeFile(path.join(root, 'src/server/fedSentimentSeed.json'), `${JSON.stringify(seed, null, 1)}\n`);
console.log(`Generated Fed sentiment seed: ${signals.length} signals, version ${fingerprint}.`);
