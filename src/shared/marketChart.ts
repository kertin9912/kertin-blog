export const MARKET_SYMBOLS = ['SPY', 'QQQ', 'NVDA'] as const;
export type MarketSymbol = (typeof MARKET_SYMBOLS)[number];

export type MarketPricePoint = {
	date: string;
	close: number;
};

export const MARKET_RETURN_BOUNDARIES = {
	warsh: '2026-05-22',
	trumpSecondTerm: '2025-01-20',
} as const;

export type MarketContextReturn = {
	percent: number | null;
	days: number | null;
};

export type MarketContext = {
	athPrice: number | null;
	athDate: string | null;
	daysSinceAth: number | null;
	drawdownPercent: number | null;
	warsh: MarketContextReturn;
	trumpSecondTerm: MarketContextReturn;
};

export type MarketChartData = {
	symbol: MarketSymbol;
	name: string;
	currency: 'USD';
	points: MarketPricePoint[];
	asOf: string;
	fetchedAt: string;
	source: 'Twelve Data';
	context: MarketContext;
	stale?: boolean;
};

export function isMarketSymbol(value: string): value is MarketSymbol {
	return (MARKET_SYMBOLS as readonly string[]).includes(value);
}
