import type { MacroPoint } from './macro';

export const US_MACRO_GROUPS = ['demand', 'labor', 'inflation', 'policy', 'housing'] as const;
export type UsMacroGroup = (typeof US_MACRO_GROUPS)[number];

export const US_MACRO_METRICS = [
	{ id: 'gdp', group: 'demand', unit: 'percent', precision: 1, chart: 'bar', frequency: 'quarterly', fredId: 'A191RL1Q225SBEA' },
	{ id: 'realPce', group: 'demand', unit: 'percent', precision: 2, chart: 'line', frequency: 'monthly', fredId: 'PCEC96' },
	{ id: 'realRetailSales', group: 'demand', unit: 'percent', precision: 2, chart: 'line', frequency: 'monthly', fredId: 'RRSFS' },
	{ id: 'industrialProduction', group: 'demand', unit: 'percent', precision: 2, chart: 'line', frequency: 'monthly', fredId: 'INDPRO' },
	{ id: 'payrolls', group: 'labor', unit: 'thousands', precision: 0, chart: 'bar', frequency: 'monthly', fredId: 'PAYEMS' },
	{ id: 'unemployment', group: 'labor', unit: 'percent', precision: 1, chart: 'line', frequency: 'monthly', fredId: 'UNRATE' },
	{ id: 'participation', group: 'labor', unit: 'percent', precision: 1, chart: 'line', frequency: 'monthly', fredId: 'CIVPART' },
	{ id: 'averageHourlyEarnings', group: 'labor', unit: 'percent', precision: 2, chart: 'line', frequency: 'monthly', fredId: 'CES0500000003' },
	{ id: 'initialClaims', group: 'labor', unit: 'thousands', precision: 0, chart: 'line', frequency: 'weekly', fredId: 'ICSA' },
	{ id: 'jobOpenings', group: 'labor', unit: 'thousands', precision: 0, chart: 'line', frequency: 'monthly', fredId: 'JTSJOL' },
	{ id: 'cpi', group: 'inflation', unit: 'percent', precision: 2, chart: 'line', frequency: 'monthly', fredId: 'CPIAUCNS' },
	{ id: 'coreCpi', group: 'inflation', unit: 'percent', precision: 2, chart: 'line', frequency: 'monthly', fredId: 'CPILFENS' },
	{ id: 'pce', group: 'inflation', unit: 'percent', precision: 2, chart: 'line', frequency: 'monthly', fredId: 'PCEPI' },
	{ id: 'corePce', group: 'inflation', unit: 'percent', precision: 2, chart: 'line', frequency: 'monthly', fredId: 'PCEPILFE' },
	{ id: 'fedFunds', group: 'policy', unit: 'percent', precision: 2, chart: 'line', frequency: 'daily', fredId: 'DFF' },
	{ id: 'treasury10y', group: 'policy', unit: 'percent', precision: 2, chart: 'line', frequency: 'daily', fredId: 'DGS10' },
	{ id: 'curve2s10s', group: 'policy', unit: 'percent', precision: 2, chart: 'line', frequency: 'daily', fredId: 'T10Y2Y' },
	{ id: 'highYieldSpread', group: 'policy', unit: 'percent', precision: 2, chart: 'line', frequency: 'daily', fredId: 'BAMLH0A0HYM2' },
	{ id: 'realDisposableIncome', group: 'housing', unit: 'percent', precision: 2, chart: 'line', frequency: 'monthly', fredId: 'DSPIC96' },
	{ id: 'consumerSentiment', group: 'housing', unit: 'index', precision: 1, chart: 'line', frequency: 'monthly', fredId: 'UMCSENT' },
	{ id: 'housingStarts', group: 'housing', unit: 'thousands', precision: 0, chart: 'line', frequency: 'monthly', fredId: 'HOUST' },
	{ id: 'mortgage30y', group: 'housing', unit: 'percent', precision: 2, chart: 'line', frequency: 'weekly', fredId: 'MORTGAGE30US' },
] as const;

export type UsMacroMetricId = (typeof US_MACRO_METRICS)[number]['id'];
export type UsMacroMetricDescriptor = (typeof US_MACRO_METRICS)[number];
export type UsMacroUnit = UsMacroMetricDescriptor['unit'];
export type UsMacroFrequency = UsMacroMetricDescriptor['frequency'];
export type UsMacroChartKind = UsMacroMetricDescriptor['chart'];

export const US_MACRO_SUMMARY_IDS = ['gdp', 'unemployment', 'cpi', 'fedFunds'] as const satisfies readonly UsMacroMetricId[];

export type UsMacroMetric = {
	id: UsMacroMetricId;
	latest: MacroPoint;
	previous: MacroPoint | null;
	history: MacroPoint[];
};

export type UsMacroDashboardData = {
	metrics: UsMacroMetric[];
	fetchedAt: string;
	latestObservation: string;
	source: 'FRED';
	stale?: boolean;
};

export const US_MACRO_SOURCE_URL = 'https://fred.stlouisfed.org/';

export function usMacroSeriesUrl(metric: Pick<UsMacroMetricDescriptor, 'fredId'>) {
	return `https://fred.stlouisfed.org/series/${encodeURIComponent(metric.fredId)}`;
}

export function usMacroDescriptor(id: UsMacroMetricId): UsMacroMetricDescriptor {
	return US_MACRO_METRICS.find((metric) => metric.id === id)!;
}
