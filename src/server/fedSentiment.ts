import seedJson from './fedSentimentSeed.json';
import {
	FED_CONFIDENCE_LEVELS,
	FED_EVIDENCE_TYPES,
	FED_SCHEMA,
	FED_SOURCE_KINDS,
	FED_VENUES,
	FED_WEIGHTING,
	buildFedTrend,
	fedTrendIsStale,
	isFedLocale,
	type FedComponent,
	type FedConfidence,
	type FedEvidenceType,
	type FedLocale,
	type FedPayload,
	type FedSignalView,
	type FedSourceKind,
	type FedVenue,
} from '../shared/fedSentiment';

type SeedQuote = { en: string; zh: string; fr: string };
type SeedAnalysis = Record<FedLocale, { summary: string; depth: string }>;
type SeedSignal = {
	id: string;
	participantId: string;
	date: string;
	title: string;
	titleZh: string;
	titleFr: string;
	venue: string;
	outlet: string;
	sourceKind: string;
	evidence: string;
	sourceUrl: string;
	sourceNote: string | null;
	score: number;
	confidence: string;
	components: Record<FedComponent, number>;
	quotes: SeedQuote[];
	analysis: SeedAnalysis;
	model: string | null;
};
type SeedData = {
	version: string;
	generatedAt: string;
	model: string | null;
	reviewed: number;
	included: number;
	excluded: number;
	signals: SeedSignal[];
};

type SignalRow = {
	id: string;
	participant_id: string;
	published_at: string;
	title: string;
	title_zh: string;
	title_fr: string;
	venue: string;
	outlet: string;
	source_kind: string;
	evidence: string;
	source_url: string;
	source_note: string | null;
	score: number;
	confidence: string;
	components: string;
	quotes: string;
	analysis: string;
	model: string | null;
};

const seed = seedJson as SeedData;
export const FED_SENTIMENT_SEED_VERSION = seed.version;

export async function ensureFedSentimentSeed(db: D1Database) {
	const current = await db.prepare('SELECT value FROM fed_sentiment_meta WHERE key = ?').bind('seed_version').first<{ value: string }>();
	if (current?.value === seed.version) return;
	const now = new Date().toISOString();
	const statements: D1PreparedStatement[] = [db.prepare('DELETE FROM fed_sentiment_signals')];
	for (const signal of seed.signals) {
		statements.push(
			db.prepare(`INSERT INTO fed_sentiment_signals
				(id, participant_id, published_at, title, title_zh, title_fr, venue, outlet, source_kind, evidence, source_url, source_note, score, confidence, components, quotes, analysis, model, created_at, updated_at)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
				.bind(
					signal.id,
					signal.participantId,
					signal.date,
					signal.title,
					signal.titleZh,
					signal.titleFr,
					signal.venue,
					signal.outlet,
					signal.sourceKind,
					signal.evidence,
					signal.sourceUrl,
					signal.sourceNote,
					signal.score,
					signal.confidence,
					JSON.stringify(signal.components),
					JSON.stringify(signal.quotes),
					JSON.stringify(signal.analysis),
					signal.model,
					now,
					now,
				),
		);
	}
	for (const [key, value] of Object.entries({
		generated_at: seed.generatedAt,
		model: seed.model ?? '',
		reviewed: String(seed.reviewed),
		excluded: String(seed.excluded),
	})) {
		statements.push(
			db.prepare('INSERT INTO fed_sentiment_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
				.bind(key, value),
		);
	}
	statements.push(
		db.prepare('INSERT INTO fed_sentiment_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
			.bind('seed_version', seed.version),
	);
	await db.batch(statements);
}

function parseJson<T>(value: string, field: string, id: string): T {
	try {
		return JSON.parse(value) as T;
	} catch {
		throw new Error(`Invalid ${field} JSON for ${id}.`);
	}
}

export async function loadFedSentiment(db: D1Database, requestedLocale: string | undefined): Promise<FedPayload> {
	const locale: FedLocale = isFedLocale(requestedLocale) ? requestedLocale : 'en';
	await ensureFedSentimentSeed(db);
	const result = await db.prepare(`SELECT id, participant_id, published_at, title, title_zh, title_fr, venue, outlet, source_kind, evidence,
		source_url, source_note, score, confidence, components, quotes, analysis, model
		FROM fed_sentiment_signals ORDER BY published_at ASC, id ASC`).all<SignalRow>();
	const signals: FedSignalView[] = result.results.map((row) => {
		const quotes = parseJson<SeedQuote[]>(row.quotes, 'quotes', row.id);
		const analysis = parseJson<SeedAnalysis>(row.analysis, 'analysis', row.id);
		const components = parseJson<Record<FedComponent, number>>(row.components, 'components', row.id);
		const selected = analysis[locale];
		if (!selected) throw new Error(`Missing ${locale} analysis for ${row.id}.`);
		if (!FED_VENUES.includes(row.venue as FedVenue)) throw new Error(`Unknown venue for ${row.id}.`);
		if (!FED_SOURCE_KINDS.includes(row.source_kind as FedSourceKind)) throw new Error(`Unknown source kind for ${row.id}.`);
		if (!FED_EVIDENCE_TYPES.includes(row.evidence as FedEvidenceType)) throw new Error(`Unknown evidence type for ${row.id}.`);
		if (!FED_CONFIDENCE_LEVELS.includes(row.confidence as FedConfidence)) throw new Error(`Unknown confidence for ${row.id}.`);
		return {
			id: row.id,
			participantId: row.participant_id as FedSignalView['participantId'],
			date: row.published_at,
			title: locale === 'zh' ? row.title_zh : locale === 'fr' ? row.title_fr : row.title,
			originalTitle: row.title,
			venue: row.venue as FedVenue,
			outlet: row.outlet,
			sourceKind: row.source_kind as FedSourceKind,
			evidence: row.evidence as FedEvidenceType,
			sourceUrl: row.source_url,
			sourceNote: row.source_note,
			score: row.score,
			confidence: row.confidence as FedConfidence,
			components,
			quotes: quotes.map((quote) => ({
				original: quote.en,
				translation: locale === 'en' ? null : quote[locale],
			})),
			analysis: selected,
		};
	});
	const trend = buildFedTrend(signals);
	if (!trend) throw new Error('No Fed sentiment readings are available.');
	return {
		schema: FED_SCHEMA,
		weighting: FED_WEIGHTING,
		asOf: trend.asOf,
		index: trend.index,
		dispersion: trend.dispersion,
		flow: trend.flow,
		changeSinceLastMeeting: trend.changeSinceLastMeeting,
		lastMeeting: trend.lastMeeting,
		nextMeeting: trend.nextMeeting,
		series: trend.series,
		fetchedAt: seed.generatedAt,
		stale: fedTrendIsStale(trend.asOf),
		scale: { min: 0, max: 100, neutral: 50 },
		generatedAt: seed.generatedAt,
		coverageStart: signals[0]?.date ?? null,
		coverageEnd: signals.at(-1)?.date ?? null,
		reviewed: seed.reviewed,
		excluded: seed.excluded,
		participantCount: trend.participantCount,
		signalCount: signals.length,
		officialCount: signals.filter((signal) => signal.sourceKind === 'official').length,
		mediaCount: signals.filter((signal) => signal.sourceKind === 'media').length,
		fullTextCount: signals.filter((signal) => signal.evidence === 'full-text').length,
		reportCount: signals.filter((signal) => signal.evidence === 'report').length,
		model: seed.model,
		signals,
	};
}
