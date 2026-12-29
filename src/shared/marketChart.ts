export const MARKET_SYMBOLS = ['SPY', 'QQQ', 'NVDA'] as const;
export type MarketSymbol = (typeof MARKET_SYMBOLS)[number];

export type MarketPricePoint = {
	date: string;
	close: number;
};

export type MarketChartData = {
	symbol: MarketSymbol;
	name: string;
	currency: 'USD';
	points: MarketPricePoint[];
	asOf: string;
	fetchedAt: string;
	source: 'Twelve Data';
	stale?: boolean;
};

export function isMarketSymbol(value: string): value is MarketSymbol {
	return (MARKET_SYMBOLS as readonly string[]).includes(value);
}
