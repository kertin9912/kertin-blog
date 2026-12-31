export const FED_LOCALES = ['en', 'zh', 'fr'] as const;
export type FedLocale = (typeof FED_LOCALES)[number];

export const FED_VENUES = [
	'speech',
	'press-conference',
	'fomc-statement',
	'testimony',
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
export type FedVoting = 'voter' | 'alternate' | 'participant' | 'former';
export type FedGender = 'm' | 'f';

export type FedCurrentParticipantId =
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

export type FedFormerParticipantId =
	| 'brainard'
	| 'clarida'
	| 'quarles'
	| 'kugler'
	| 'miran'
	| 'evans'
	| 'rosengren'
	| 'george'
	| 'bullard'
	| 'mester'
	| 'harker'
	| 'bostic'
	| 'kaplan'
	| 'montgomery'
	| 'black'
	| 'ooneill'
	| 'dubbert'
	| 'meder';

export type FedParticipantId = FedCurrentParticipantId | FedFormerParticipantId;

export type FedParticipant = {
	id: FedParticipantId;
	name: string;
	role: FedRole;
	institution: FedInstitution;
	voting: FedVoting;
	gender: FedGender;
	servedFrom: string;
	servedTo: string | null;
};

/**
 * The 19 policy officials who take part in FOMC deliberations: the seven Board
 * governors and the twelve Reserve Bank presidents. `voting` is the 2026 role;
 * alternative and non-voting presidents still attend and contribute.
 */
export const FED_PARTICIPANTS = [
	{ id: 'warsh', name: 'Kevin Warsh', role: 'chair', institution: 'board', voting: 'voter', gender: 'm', servedFrom: '2026-05-22', servedTo: null },
	{ id: 'jefferson', name: 'Philip N. Jefferson', role: 'viceChair', institution: 'board', voting: 'voter', gender: 'm', servedFrom: '2022-05-23', servedTo: null },
	{ id: 'bowman', name: 'Michelle W. Bowman', role: 'viceChairSupervision', institution: 'board', voting: 'voter', gender: 'f', servedFrom: '2018-11-26', servedTo: null },
	{ id: 'barr', name: 'Michael S. Barr', role: 'governor', institution: 'board', voting: 'voter', gender: 'm', servedFrom: '2022-07-19', servedTo: null },
	{ id: 'cook', name: 'Lisa D. Cook', role: 'governor', institution: 'board', voting: 'voter', gender: 'f', servedFrom: '2022-05-23', servedTo: null },
	{ id: 'powell', name: 'Jerome H. Powell', role: 'governor', institution: 'board', voting: 'voter', gender: 'm', servedFrom: '2012-05-25', servedTo: null },
	{ id: 'waller', name: 'Christopher J. Waller', role: 'governor', institution: 'board', voting: 'voter', gender: 'm', servedFrom: '2020-12-18', servedTo: null },
	{ id: 'collins', name: 'Susan M. Collins', role: 'president', institution: 'boston', voting: 'participant', gender: 'f', servedFrom: '2022-07-01', servedTo: null },
	{ id: 'williams', name: 'John C. Williams', role: 'president', institution: 'newYork', voting: 'voter', gender: 'm', servedFrom: '2018-06-18', servedTo: null },
	{ id: 'paulson', name: 'Anna Paulson', role: 'president', institution: 'philadelphia', voting: 'voter', gender: 'f', servedFrom: '2025-07-01', servedTo: null },
	{ id: 'hammack', name: 'Beth M. Hammack', role: 'president', institution: 'cleveland', voting: 'voter', gender: 'f', servedFrom: '2024-08-21', servedTo: null },
	{ id: 'barkin', name: 'Thomas I. Barkin', role: 'president', institution: 'richmond', voting: 'alternate', gender: 'm', servedFrom: '2018-01-01', servedTo: null },
	{ id: 'venable', name: 'Cheryl Venable', role: 'interimPresident', institution: 'atlanta', voting: 'alternate', gender: 'f', servedFrom: '2026-03-01', servedTo: null },
	{ id: 'goolsbee', name: 'Austan D. Goolsbee', role: 'president', institution: 'chicago', voting: 'alternate', gender: 'm', servedFrom: '2023-01-09', servedTo: null },
	{ id: 'musalem', name: 'Alberto G. Musalem', role: 'president', institution: 'stLouis', voting: 'participant', gender: 'm', servedFrom: '2024-04-02', servedTo: null },
	{ id: 'kashkari', name: 'Neel Kashkari', role: 'president', institution: 'minneapolis', voting: 'voter', gender: 'm', servedFrom: '2016-01-01', servedTo: null },
	{ id: 'schmid', name: 'Jeffrey R. Schmid', role: 'president', institution: 'kansasCity', voting: 'participant', gender: 'm', servedFrom: '2023-08-21', servedTo: null },
	{ id: 'logan', name: 'Lorie K. Logan', role: 'president', institution: 'dallas', voting: 'voter', gender: 'f', servedFrom: '2022-08-22', servedTo: null },
	{ id: 'daly', name: 'Mary C. Daly', role: 'president', institution: 'sanFrancisco', voting: 'alternate', gender: 'f', servedFrom: '2018-10-01', servedTo: null },
] as const satisfies readonly FedParticipant[];

/**
 * FOMC participants whose terms ended during the 2020–2026 window, including
 * the Bank first vice presidents who served as interim presidents. Their
 * readings enter the index only while they held the office.
 */
export const FED_FORMER_PARTICIPANTS = [
	{ id: 'brainard', name: 'Lael Brainard', role: 'viceChair', institution: 'board', voting: 'former', gender: 'f', servedFrom: '2014-06-16', servedTo: '2023-02-18' },
	{ id: 'clarida', name: 'Richard H. Clarida', role: 'viceChair', institution: 'board', voting: 'former', gender: 'm', servedFrom: '2018-09-17', servedTo: '2022-01-14' },
	{ id: 'quarles', name: 'Randal K. Quarles', role: 'viceChairSupervision', institution: 'board', voting: 'former', gender: 'm', servedFrom: '2017-10-13', servedTo: '2021-12-25' },
	{ id: 'kugler', name: 'Adriana D. Kugler', role: 'governor', institution: 'board', voting: 'former', gender: 'f', servedFrom: '2023-09-13', servedTo: '2025-08-08' },
	{ id: 'miran', name: 'Stephen I. Miran', role: 'governor', institution: 'board', voting: 'former', gender: 'm', servedFrom: '2025-09-16', servedTo: '2026-05-21' },
	{ id: 'evans', name: 'Charles L. Evans', role: 'president', institution: 'chicago', voting: 'former', gender: 'm', servedFrom: '2007-01-01', servedTo: '2023-01-08' },
	{ id: 'rosengren', name: 'Eric Rosengren', role: 'president', institution: 'boston', voting: 'former', gender: 'm', servedFrom: '2007-07-01', servedTo: '2021-09-30' },
	{ id: 'george', name: 'Esther L. George', role: 'president', institution: 'kansasCity', voting: 'former', gender: 'f', servedFrom: '2011-10-01', servedTo: '2023-01-31' },
	{ id: 'bullard', name: 'James Bullard', role: 'president', institution: 'stLouis', voting: 'former', gender: 'm', servedFrom: '2008-04-01', servedTo: '2023-07-12' },
	{ id: 'mester', name: 'Loretta J. Mester', role: 'president', institution: 'cleveland', voting: 'former', gender: 'f', servedFrom: '2014-07-01', servedTo: '2024-06-30' },
	{ id: 'harker', name: 'Patrick T. Harker', role: 'president', institution: 'philadelphia', voting: 'former', gender: 'm', servedFrom: '2015-07-01', servedTo: '2025-06-30' },
	{ id: 'bostic', name: 'Raphael W. Bostic', role: 'president', institution: 'atlanta', voting: 'former', gender: 'm', servedFrom: '2017-06-05', servedTo: '2026-02-28' },
	{ id: 'kaplan', name: 'Robert S. Kaplan', role: 'president', institution: 'dallas', voting: 'former', gender: 'm', servedFrom: '2015-10-08', servedTo: '2021-10-08' },
	{ id: 'montgomery', name: 'Kenneth C. Montgomery', role: 'interimPresident', institution: 'boston', voting: 'former', gender: 'm', servedFrom: '2021-10-01', servedTo: '2022-06-30' },
	{ id: 'black', name: 'Meredith N. Black', role: 'interimPresident', institution: 'dallas', voting: 'former', gender: 'f', servedFrom: '2021-10-09', servedTo: '2022-08-21' },
	{ id: 'ooneill', name: "Kathleen O'Neill", role: 'interimPresident', institution: 'stLouis', voting: 'former', gender: 'f', servedFrom: '2023-07-13', servedTo: '2024-04-01' },
	{ id: 'dubbert', name: 'Kelly Dubbert', role: 'interimPresident', institution: 'kansasCity', voting: 'former', gender: 'f', servedFrom: '2023-02-01', servedTo: '2023-08-20' },
	{ id: 'meder', name: 'Mark S. Meder', role: 'interimPresident', institution: 'cleveland', voting: 'former', gender: 'm', servedFrom: '2024-07-01', servedTo: '2024-08-20' },
] as const satisfies readonly FedParticipant[];

export const FED_ALL_PARTICIPANTS: readonly FedParticipant[] = [...FED_PARTICIPANTS, ...FED_FORMER_PARTICIPANTS];

/**
 * Institutional influence weights used by the FOMC-speak index. The chair gets
 * 200 shares, every other voting member 1, and non-voting participants 0.5.
 * Two hundred puts the chair far above the largest possible combined weight of
 * the other 18 participants (18), so the index follows the sitting chair's
 * latest stance while retaining a small committee adjustment. The official
 * FOMC statement is also attributed to the sitting chair. These are editorial
 * institutional weights, not official Federal Reserve voting rules,
 * market-impact estimates or data from another vendor.
 */
export const FED_WEIGHTS = { chair: 200, otherVoter: 1, nonVoter: 0.5 } as const;

export type FedWeighting = {
	scheme: 'chair-dominant-role-voting';
	chair: 200;
	otherVoter: 1;
	nonVoter: 0.5;
	invariant: string;
};

export const FED_WEIGHTING: FedWeighting = {
	scheme: 'chair-dominant-role-voting',
	chair: FED_WEIGHTS.chair,
	otherVoter: FED_WEIGHTS.otherVoter,
	nonVoter: FED_WEIGHTS.nonVoter,
	invariant: 'Chair weight (200) exceeds the maximum combined weight of the other 18 participants (18).',
};

/**
 * The four rotating Reserve Bank districts that voted in each FOMC year, in
 * addition to the permanent New York Fed seat and all seated Board governors.
 * 2020–2026 are taken from the official FOMC meeting minutes; 2027 is the
 * rotation published by the St. Louis Fed. The table is deliberately explicit
 * so annual voting rights never get inferred from the 2026 roster.
 */
export const FED_REGIONAL_VOTERS_BY_YEAR: Record<number, readonly FedInstitution[]> = {
	2020: ['philadelphia', 'dallas', 'minneapolis', 'cleveland'],
	2021: ['richmond', 'atlanta', 'sanFrancisco', 'chicago'],
	2022: ['boston', 'stLouis', 'kansasCity', 'cleveland'],
	2023: ['chicago', 'philadelphia', 'minneapolis', 'dallas'],
	2024: ['richmond', 'atlanta', 'sanFrancisco', 'cleveland'],
	2025: ['boston', 'chicago', 'stLouis', 'kansasCity'],
	2026: ['philadelphia', 'cleveland', 'minneapolis', 'dallas'],
	2027: ['richmond', 'chicago', 'sanFrancisco', 'atlanta'],
};

export const FED_SCHEMA = 'kertin.fed-sentiment/v4';
export const FED_FLOW_WINDOW_DAYS = 30;
export const FED_STALE_AFTER_DAYS = 30;

/**
 * Scheduled FOMC decision dates (the second day of each meeting), taken from
 * the Federal Reserve Board's official calendar. These are calendar anchors
 * only: every score in the index still comes from our own FOMC-participant
 * appearance analysis.
 */
export const FOMC_DECISION_DATES = [
	'2020-01-29',
	'2020-03-03',
	'2020-03-15',
	'2020-04-29',
	'2020-06-10',
	'2020-07-29',
	'2020-09-16',
	'2020-11-05',
	'2020-12-16',
	'2021-01-27',
	'2021-03-17',
	'2021-04-28',
	'2021-06-16',
	'2021-07-28',
	'2021-09-22',
	'2021-11-03',
	'2021-12-15',
	'2022-01-26',
	'2022-03-16',
	'2022-05-04',
	'2022-06-15',
	'2022-07-27',
	'2022-09-21',
	'2022-11-02',
	'2022-12-14',
	'2023-02-01',
	'2023-03-22',
	'2023-05-03',
	'2023-06-14',
	'2023-07-26',
	'2023-09-20',
	'2023-11-01',
	'2023-12-13',
	'2024-01-31',
	'2024-03-20',
	'2024-05-01',
	'2024-06-12',
	'2024-07-31',
	'2024-09-18',
	'2024-11-07',
	'2024-12-18',
	'2025-01-29',
	'2025-03-19',
	'2025-05-07',
	'2025-06-18',
	'2025-07-30',
	'2025-09-17',
	'2025-10-29',
	'2025-12-10',
	'2026-01-28',
	'2026-03-18',
	'2026-04-29',
	'2026-06-17',
	'2026-07-29',
	'2026-09-16',
	'2026-10-28',
	'2026-12-09',
	'2027-01-27',
	'2027-03-17',
	'2027-04-28',
	'2027-06-09',
	'2027-07-28',
	'2027-09-15',
	'2027-10-27',
	'2027-11-17',
] as const;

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
	schema: typeof FED_SCHEMA;
	weighting: FedWeighting;
	asOf: string;
	index: number;
	dispersion: number;
	flow: number;
	changeSinceLastMeeting: number;
	lastMeeting: string;
	nextMeeting: string;
	series: FedSeriesPoint[];
	fetchedAt: string;
	stale: boolean;
	scale: { min: 0; max: 100; neutral: 50 };
	generatedAt: string;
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

export type FedSeriesPoint = {
	date: string;
	index: number;
};

export type FedTrend = {
	asOf: string;
	index: number;
	dispersion: number;
	flow: number;
	changeSinceLastMeeting: number;
	lastMeeting: string;
	nextMeeting: string;
	series: FedSeriesPoint[];
	participantCount: number;
};

export function isFedLocale(value: string | undefined): value is FedLocale {
	return value === 'en' || value === 'zh' || value === 'fr';
}

export function fedParticipant(id: string): FedParticipant | undefined {
	return FED_ALL_PARTICIPANTS.find((participant) => participant.id === id);
}

export function fedParticipantIsActive(id: string, date: string) {
	const participant = fedParticipant(id);
	if (!participant) return true;
	return date >= participant.servedFrom && (participant.servedTo === null || date <= participant.servedTo);
}

/**
 * Role held on a specific calendar date. The participant records store the
 * current/final role, which is not enough for roles that changed while the
 * person stayed on the Board (Powell chair → governor after 2026-05-22,
 * Jefferson governor → vice chair, Bowman governor → vice chair for
 * supervision, Barr vice chair for supervision → governor, Brainard governor →
 * vice chair, Quarles vice chair for supervision → governor).
 */
export function fedParticipantRoleAt(id: string, date: string): FedRole | null {
	const participant = fedParticipant(id);
	if (!participant) return null;
	if (id === 'powell') return date < '2026-05-22' ? 'chair' : 'governor';
	if (id === 'warsh') return 'chair';
	if (id === 'jefferson') return date >= '2023-09-13' ? 'viceChair' : 'governor';
	if (id === 'bowman') return date >= '2025-06-09' ? 'viceChairSupervision' : 'governor';
	if (id === 'barr') return date >= '2022-07-19' && date <= '2025-02-28' ? 'viceChairSupervision' : 'governor';
	if (id === 'brainard') return date >= '2022-05-23' ? 'viceChair' : 'governor';
	if (id === 'quarles') return date <= '2021-10-13' ? 'viceChairSupervision' : 'governor';
	return participant.role;
}

/**
 * Editorial institutional influence weight for one participant on one date.
 * The chair dominates: 20 shares against one share per other voter and half a
 * share for non-voters. Interim presidents are treated as non-voters.
 */
export function fedParticipantWeight(id: string, date: string): number {
	const participant = fedParticipant(id);
	if (!participant || !fedParticipantIsActive(id, date)) return 0;
	const role = fedParticipantRoleAt(id, date);
	if (role === 'chair') return FED_WEIGHTS.chair;
	if (participant.institution === 'board') return FED_WEIGHTS.otherVoter;
	if (role === 'interimPresident') return FED_WEIGHTS.nonVoter;
	if (participant.institution === 'newYork') return FED_WEIGHTS.otherVoter;
	const voters = FED_REGIONAL_VOTERS_BY_YEAR[Number(date.slice(0, 4))];
	return voters?.includes(participant.institution) ? FED_WEIGHTS.otherVoter : FED_WEIGHTS.nonVoter;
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

function round2(value: number) {
	return Math.round(value * 100) / 100;
}

type WeightedScore = { score: number; weight: number };

function weightedMean(items: WeightedScore[]) {
	const totalWeight = items.reduce((total, item) => total + item.weight, 0);
	if (totalWeight <= 0) return Number.NaN;
	return items.reduce((total, item) => total + item.score * item.weight, 0) / totalWeight;
}

function weightedDispersion(items: WeightedScore[], average: number) {
	const totalWeight = items.reduce((total, item) => total + item.weight, 0);
	if (totalWeight <= 0) return 0;
	return Math.sqrt(items.reduce((total, item) => total + item.weight * (item.score - average) ** 2, 0) / totalWeight);
}

function signalVenueRank(venue: FedVenue | undefined) {
	if (venue === 'fomc-statement') return 0;
	if (venue === 'press-conference') return 2;
	return 1;
}

/**
 * Our own continuous 0–100 FOMC-speak index. On every calendar day it weights
 * each participant's most recent scored appearance using the chair-dominant
 * institutional weights: chair 20, other voters 1, non-voters 0.5. The chair
 * therefore outweighs every other active participant combined. Participants
 * with no reading yet are left out until their first one arrives; the daily
 * series carries the available-panel index forward between appearances.
 */
export function buildFedTrend(signals: Array<
	Pick<FedSignalView, 'date' | 'participantId' | 'score'> &
	Partial<Pick<FedSignalView, 'venue' | 'id'>>
>, options: {
	meetings?: readonly string[];
	flowWindowDays?: number;
} = {}): FedTrend | null {
	if (signals.length === 0) return null;
	const ordered = [...signals]
		.filter((signal) => fedParticipantIsActive(signal.participantId, signal.date))
		.sort((left, right) => left.date.localeCompare(right.date)
			|| left.participantId.localeCompare(right.participantId)
			|| signalVenueRank(left.venue) - signalVenueRank(right.venue)
			|| (left.id ?? '').localeCompare(right.id ?? ''));
	if (ordered.length === 0) return null;
	const latest = new Map<string, number>();
	const byDate = new Map<string, Array<Pick<FedSignalView, 'date' | 'participantId' | 'score'>>>();
	for (const signal of ordered) {
		const entries = byDate.get(signal.date) ?? [];
		entries.push(signal);
		byDate.set(signal.date, entries);
	}
	const series: FedSeriesPoint[] = [];
	const asOf = ordered[ordered.length - 1]!.date;
	for (let date = ordered[0]!.date; date <= asOf; date = addFedDays(date, 1)) {
		for (const entry of byDate.get(date) ?? []) latest.set(entry.participantId, entry.score);
		const active = [...latest.entries()]
			.map(([id, score]) => ({ score, weight: fedParticipantWeight(id, date) }))
			.filter((entry) => entry.weight > 0);
		if (active.length) series.push({ date, index: round2(weightedMean(active)) });
	}
	const last = series[series.length - 1]!;
	const latestAtAsOf = [...latest.entries()]
		.map(([id, score]) => ({ score, weight: fedParticipantWeight(id, asOf) }))
		.filter((entry) => entry.weight > 0);
	const latestMean = weightedMean(latestAtAsOf);
	const dispersion = round2(weightedDispersion(latestAtAsOf, latestMean));
	const cutoff = addFedDays(asOf, -((options.flowWindowDays ?? FED_FLOW_WINDOW_DAYS) - 1));
	const flowScores = ordered
		.filter((signal) => signal.date >= cutoff && signal.date <= asOf)
		.map((signal) => ({ score: signal.score, weight: fedParticipantWeight(signal.participantId, signal.date) }))
		.filter((entry) => entry.weight > 0);
	const meetings = options.meetings ?? FOMC_DECISION_DATES;
	const lastMeeting = [...meetings].reverse().find((date) => date <= asOf);
	const nextMeeting = meetings.find((date) => date > asOf);
	if (!lastMeeting || !nextMeeting) throw new Error('The FOMC calendar does not cover this Fed sentiment asOf date.');
	const atMeeting = [...series].reverse().find((point) => point.date <= lastMeeting) ?? series[0]!;
	return {
		asOf,
		index: last.index,
		dispersion,
		flow: round2(weightedMean(flowScores)),
		changeSinceLastMeeting: round2(last.index - atMeeting.index),
		lastMeeting,
		nextMeeting,
		series,
		participantCount: latestAtAsOf.length,
	};
}

export function fedTrendIsStale(asOf: string, now = Date.now()) {
	return now - fedDateMs(asOf) > FED_STALE_AFTER_DAYS * 86_400_000;
}

export function filterFedRange<T extends { date: string }>(signals: T[], range: FedRange, asOf: string): T[] {
	const cutoff = range === 'all' ? null : addFedDays(asOf, range === '90d' ? -90 : -30);
	return signals.filter((signal) => signal.date <= asOf && (cutoff === null || signal.date >= cutoff));
}
