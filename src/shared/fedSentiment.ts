export const FED_LOCALES = ['en', 'zh', 'fr'] as const;
export type FedLocale = (typeof FED_LOCALES)[number];

export const FED_VENUES = [
	'speech',
	'press-conference',
	'television',
	'podcast',
	'panel',
	'message',
	'written-post',
] as const;
export type FedVenue = (typeof FED_VENUES)[number];

export const FED_SOURCE_KINDS = ['official', 'media'] as const;
export type FedSourceKind = (typeof FED_SOURCE_KINDS)[number];

export const FED_EVIDENCE_TYPES = ['full-text', 'report'] as const;
export type FedEvidenceType = (typeof FED_EVIDENCE_TYPES)[number];

export const FED_CONFIDENCE_LEVELS = ['high', 'medium', 'low'] as const;
export type FedConfidence = (typeof FED_CONFIDENCE_LEVELS)[number];

export const FED_COMPONENTS = ['inflation', 'employment', 'policyPath'] as const;
export type FedComponent = (typeof FED_COMPONENTS)[number];

export const FED_RANGES = ['all', '90d', '30d'] as const;
export type FedRange = (typeof FED_RANGES)[number];

export type FedScoreBand = 'strong-dovish' | 'dovish' | 'neutral' | 'hawkish' | 'strong-hawkish';

export type FedRole = 'chair' | 'viceChair' | 'viceChairSupervision' | 'governor' | 'president' | 'interimPresident';
export type FedInstitution =
	| 'board'
	| 'boston'
	| 'newYork'
	| 'philadelphia'
	| 'cleveland'
	| 'richmond'
	| 'atlanta'
	| 'chicago'
	| 'stLouis'
	| 'minneapolis'
	| 'kansasCity'
	| 'dallas'
	| 'sanFrancisco';
export type FedVoting = 'voter' | 'alternate' | 'participant';
export type FedGender = 'm' | 'f';

export type FedParticipantId =
	| 'warsh'
	| 'jefferson'
	| 'bowman'
	| 'barr'
	| 'cook'
	| 'powell'
	| 'waller'
	| 'collins'
	| 'williams'
	| 'paulson'
	| 'hammack'
	| 'barkin'
	| 'venable'
	| 'goolsbee'
	| 'musalem'
	| 'kashkari'
	| 'schmid'
	| 'logan'
	| 'daly';

export type FedParticipant = {
	id: FedParticipantId;
	name: string;
	role: FedRole;
	institution: FedInstitution;
	voting: FedVoting;
	gender: FedGender;
};

/**
 * The 19 policy officials who take part in FOMC deliberations: the seven Board
 * governors and the twelve Reserve Bank presidents. `voting` is the 2026 role;
 * alternative and non-voting presidents still attend and contribute.
 */
export const FED_PARTICIPANTS = [
	{ id: 'warsh', name: 'Kevin Warsh', role: 'chair', institution: 'board', voting: 'voter', gender: 'm' },
	{ id: 'jefferson', name: 'Philip N. Jefferson', role: 'viceChair', institution: 'board', voting: 'voter', gender: 'm' },
	{ id: 'bowman', name: 'Michelle W. Bowman', role: 'viceChairSupervision', institution: 'board', voting: 'voter', gender: 'f' },
	{ id: 'barr', name: 'Michael S. Barr', role: 'governor', institution: 'board', voting: 'voter', gender: 'm' },
	{ id: 'cook', name: 'Lisa D. Cook', role: 'governor', institution: 'board', voting: 'voter', gender: 'f' },
	{ id: 'powell', name: 'Jerome H. Powell', role: 'governor', institution: 'board', voting: 'voter', gender: 'm' },
	{ id: 'waller', name: 'Christopher J. Waller', role: 'governor', institution: 'board', voting: 'voter', gender: 'm' },
	{ id: 'collins', name: 'Susan M. Collins', role: 'president', institution: 'boston', voting: 'participant', gender: 'f' },
	{ id: 'williams', name: 'John C. Williams', role: 'president', institution: 'newYork', voting: 'voter', gender: 'm' },
	{ id: 'paulson', name: 'Anna Paulson', role: 'president', institution: 'philadelphia', voting: 'voter', gender: 'f' },
	{ id: 'hammack', name: 'Beth M. Hammack', role: 'president', institution: 'cleveland', voting: 'voter', gender: 'f' },
	{ id: 'barkin', name: 'Thomas I. Barkin', role: 'president', institution: 'richmond', voting: 'alternate', gender: 'm' },
	{ id: 'venable', name: 'Cheryl Venable', role: 'interimPresident', institution: 'atlanta', voting: 'alternate', gender: 'f' },
	{ id: 'goolsbee', name: 'Austan D. Goolsbee', role: 'president', institution: 'chicago', voting: 'alternate', gender: 'm' },
	{ id: 'musalem', name: 'Alberto G. Musalem', role: 'president', institution: 'stLouis', voting: 'participant', gender: 'm' },
	{ id: 'kashkari', name: 'Neel Kashkari', role: 'president', institution: 'minneapolis', voting: 'voter', gender: 'm' },
	{ id: 'schmid', name: 'Jeffrey R. Schmid', role: 'president', institution: 'kansasCity', voting: 'participant', gender: 'm' },
	{ id: 'logan', name: 'Lorie K. Logan', role: 'president', institution: 'dallas', voting: 'voter', gender: 'f' },
	{ id: 'daly', name: 'Mary C. Daly', role: 'president', institution: 'sanFrancisco', voting: 'alternate', gender: 'f' },
] as const satisfies readonly FedParticipant[];

/** The chart line starts once this many participants have a latest reading. */
export const FED_INDEX_MIN_COVERAGE = 10;

export type FedQuoteView = {
	original: string;
	translation: string | null;
};

export type FedSignalView = {
	id: string;
	participantId: FedParticipantId;
	date: string;
	title: string;
	originalTitle: string;
	venue: FedVenue;
	outlet: string;
	sourceKind: FedSourceKind;
	evidence: FedEvidenceType;
	sourceUrl: string;
	sourceNote: string | null;
	score: number;
	confidence: FedConfidence;
	components: Record<FedComponent, number>;
	quotes: FedQuoteView[];
	analysis: { summary: string; depth: string };
};

export type FedPayload = {
	generatedAt: string;
	asOf: string | null;
	coverageStart: string | null;
	coverageEnd: string | null;
	reviewed: number;
	excluded: number;
	participantCount: number;
	signalCount: number;
	officialCount: number;
	mediaCount: number;
	fullTextCount: number;
	reportCount: number;
	model: string | null;
	signals: FedSignalView[];
};

export type FedIndexPoint = {
	date: string;
	value: number;
	participants: number;
};

export type FedIndexSummary = {
	value: number;
	asOf: string;
	participants: number;
	series: FedIndexPoint[];
};

export function isFedLocale(value: string | undefined): value is FedLocale {
	return value === 'en' || value === 'zh' || value === 'fr';
}

export function fedParticipant(id: string): (typeof FED_PARTICIPANTS)[number] | undefined {
	return FED_PARTICIPANTS.find((participant) => participant.id === id);
}

export function fedScoreBand(score: number): FedScoreBand {
	if (score >= 80) return 'strong-hawkish';
	if (score >= 60) return 'hawkish';
	if (score >= 40) return 'neutral';
	if (score >= 20) return 'dovish';
	return 'strong-dovish';
}

export function fedDateMs(isoDate: string) {
	return Date.parse(`${isoDate}T00:00:00Z`);
}

export function addFedDays(isoDate: string, days: number) {
	return new Date(fedDateMs(isoDate) + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * A presentation index, not a vote: on each date it equally weights each
 * participant's most recent scored appearance. Participants with no reading
 * yet are left out until their first one arrives.
 */
export function computeFedIndex(signals: Array<Pick<FedSignalView, 'date' | 'participantId' | 'score'>>): FedIndexSummary | null {
	if (signals.length === 0) return null;
	const ordered = [...signals].sort((left, right) => left.date.localeCompare(right.date) || left.participantId.localeCompare(right.participantId));
	const latest = new Map<string, number>();
	const byDate = new Map<string, Array<Pick<FedSignalView, 'date' | 'participantId' | 'score'>>>();
	for (const signal of ordered) {
		const entries = byDate.get(signal.date) ?? [];
		entries.push(signal);
		byDate.set(signal.date, entries);
	}
	const series: FedIndexPoint[] = [];
	for (const [date, entries] of byDate) {
		for (const entry of entries) latest.set(entry.participantId, entry.score);
		const value = [...latest.values()].reduce((total, score) => total + score, 0) / latest.size;
		series.push({ date, value: Math.round(value * 100) / 100, participants: latest.size });
	}
	const last = series[series.length - 1]!;
	return { value: last.value, asOf: last.date, participants: last.participants, series };
}

export function fedIndexChange(series: FedIndexPoint[], days: number) {
	if (series.length === 0) return null;
	const last = series[series.length - 1]!;
	const cutoff = addFedDays(last.date, -days);
	const before = [...series].reverse().find((point) => point.date <= cutoff);
	if (!before) return null;
	return Math.round((last.value - before.value) * 100) / 100;
}

export function filterFedRange<T extends { date: string }>(signals: T[], range: FedRange, asOf: string): T[] {
	const cutoff = range === 'all' ? null : addFedDays(asOf, range === '90d' ? -90 : -30);
	return signals.filter((signal) => signal.date <= asOf && (cutoff === null || signal.date >= cutoff));
}
