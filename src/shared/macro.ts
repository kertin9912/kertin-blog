export const INFLATION_MODES = ['year', 'month', 'quarter'] as const;
export type InflationMode = (typeof INFLATION_MODES)[number];

export function isInflationMode(value: string): value is InflationMode {
	return (INFLATION_MODES as readonly string[]).includes(value);
}

export const INFLATION_MEASURES = ['CPI', 'Core CPI', 'PCE', 'Core PCE'] as const;
export type InflationMeasure = (typeof INFLATION_MEASURES)[number];

export type MacroPoint = {
	date: string;
	value: number;
};

export type InflationNowcastMetric = {
	measure: InflationMeasure;
	latest: MacroPoint | null;
	actual: MacroPoint | null;
	history: MacroPoint[];
};

export type InflationNowcastData = {
	mode: InflationMode;
	target: string;
	updated: string;
	metrics: InflationNowcastMetric[];
	fetchedAt: string;
	source: 'Cleveland Fed';
	stale?: boolean;
};

export type GdpNowData = {
	value: number;
	quarter: string;
	updated: string;
	nextUpdate: string | null;
	history: MacroPoint[];
	fetchedAt: string;
	source: 'Atlanta Fed';
	stale?: boolean;
};

export const MACRO_SOURCE_URLS = {
	inflation: 'https://www.clevelandfed.org/indicators-and-data/inflation-nowcasting',
	gdpnow: 'https://www.atlantafed.org/research-and-data/data/gdpnow',
} as const;
