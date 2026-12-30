export const STRATEGY_B_RATINGS = ['strongBuy', 'buy', 'hold', 'reduce', 'sell'] as const;
export type StrategyBRating = (typeof STRATEGY_B_RATINGS)[number];

export const STRATEGY_B_REVIEW_DATE = '2026-12-30';
export const STRATEGY_B_PRICE_DATE = '2026-12-29';
export const STRATEGY_B_EPS_PERIOD = 'FY2027E';

export type StrategyBTarget = {
	ticker: string;
	name: string;
	eps: number;
	targetPE: number;
	targetPrice: number;
	reviewPrice: number;
	rating: StrategyBRating;
	latestRelease: string;
};

/**
 * Kertin's base-case target model. Forward EPS is anchored on each company's
 * latest quarter, guidance and forward carry-forward and cross-checked against
 * consensus. The target P/E and the resulting rating are his own.
 */
export const STRATEGY_B_TARGETS = [
	{ ticker: 'NVDA', name: 'NVIDIA', eps: 9.65, targetPE: 24, targetPrice: 232, reviewPrice: 140.11, rating: 'strongBuy', latestRelease: 'Q3 FY2027' },
	{ ticker: 'GOOG', name: 'Alphabet', eps: 15.49, targetPE: 24, targetPrice: 372, reviewPrice: 281.75, rating: 'strongBuy', latestRelease: 'Q3 2026' },
	{ ticker: 'AMZN', name: 'Amazon', eps: 10.93, targetPE: 30, targetPrice: 328, reviewPrice: 273.99, rating: 'buy', latestRelease: 'Q3 2026' },
	{ ticker: 'MSFT', name: 'Microsoft', eps: 20.08, targetPE: 23, targetPrice: 462, reviewPrice: 461.84, rating: 'hold', latestRelease: 'Q1 FY2027' },
	{ ticker: 'META', name: 'Meta Platforms', eps: 35.56, targetPE: 24, targetPrice: 853, reviewPrice: 722.07, rating: 'buy', latestRelease: 'Q3 2026' },
	{ ticker: 'AAPL', name: 'Apple', eps: 9.43, targetPE: 30, targetPrice: 283, reviewPrice: 343.4, rating: 'reduce', latestRelease: 'Q4 FY2026' },
	{ ticker: 'LLY', name: 'Eli Lilly', eps: 50.89, targetPE: 30, targetPrice: 1527, reviewPrice: 1350.39, rating: 'hold', latestRelease: 'Q3 2026' },
	{ ticker: 'BRK.B', name: 'Berkshire Hathaway', eps: 22.82, targetPE: 22, targetPrice: 502, reviewPrice: 590.88, rating: 'reduce', latestRelease: 'Q3 2026' },
	{ ticker: 'AVGO', name: 'Broadcom', eps: 30.81, targetPE: 22, targetPrice: 678, reviewPrice: 397.98, rating: 'strongBuy', latestRelease: 'Q4 FY2026' },
	{ ticker: 'TSM', name: 'TSMC ADR', eps: 23.42, targetPE: 18, targetPrice: 422, reviewPrice: 342.59, rating: 'buy', latestRelease: 'Q3 2026' },
	{ ticker: 'AMD', name: 'AMD', eps: 17.65, targetPE: 32, targetPrice: 565, reviewPrice: 476.95, rating: 'buy', latestRelease: 'Q3 2026' },
] as const satisfies readonly StrategyBTarget[];

export function strategyBTargetPrice(eps: number, targetPE: number) {
	return Math.round(eps * targetPE);
}

export function strategyBUpside(target: Pick<StrategyBTarget, 'targetPrice' | 'reviewPrice'>) {
	return (target.targetPrice / target.reviewPrice - 1) * 100;
}

export function strategyBRatingFromUpside(upside: number): StrategyBRating {
	if (upside >= 30) return 'strongBuy';
	if (upside >= 15) return 'buy';
	if (upside >= -10) return 'hold';
	if (upside >= -20) return 'reduce';
	return 'sell';
}
