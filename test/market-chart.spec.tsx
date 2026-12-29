import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ChartsPage from '../src/client/pages/ChartsPage';
import MarketsPage from '../src/client/pages/MarketsPage';
import type { MarketPricePoint } from '../src/shared/marketChart';
import {
	filterMarketRange,
	formatMarketPercent,
	formatMarketPrice,
	marketDailyMove,
	marketDirection,
	marketPerformance,
	marketPriceTicks,
} from '../src/client/lib/marketChart';
import type { Locale } from '../src/client/lib/locale';

const points: MarketPricePoint[] = [
	{ date: '2024-12-31', close: 100 },
	{ date: '2025-12-31', close: 110 },
	{ date: '2026-01-02', close: 112 },
	{ date: '2026-06-30', close: 120 },
	{ date: '2026-11-30', close: 125 },
	{ date: '2026-12-31', close: 130 },
];

describe('market price chart math', () => {
	it('filters ranges by the latest date and keeps calendar boundaries safe', () => {
		expect(filterMarketRange(points, '1M').map((point) => point.date)).toEqual(['2026-11-30', '2026-12-31']);
		expect(filterMarketRange(points, '6M').map((point) => point.date)).toEqual(['2026-06-30', '2026-11-30', '2026-12-31']);
		expect(filterMarketRange(points, 'YTD').map((point) => point.date)).toEqual(['2026-01-02', '2026-06-30', '2026-11-30', '2026-12-31']);
		expect(filterMarketRange(points, '1Y').map((point) => point.date)).toEqual(['2025-12-31', '2026-01-02', '2026-06-30', '2026-11-30', '2026-12-31']);
		expect(filterMarketRange(points, '5Y')).toHaveLength(points.length);
	});

	it('computes daily moves and range performance', () => {
		const move = marketDailyMove(points);
		expect(move?.change).toBe(5);
		expect(move?.percent).toBeCloseTo(4);
		expect(marketPerformance(points)).toBeCloseTo(30);
		expect(marketDirection(1)).toBe('up');
		expect(marketDirection(-1)).toBe('down');
		expect(marketDirection(0)).toBe('flat');
	});

	it('produces padded descending price ticks and stable display formatting', () => {
		const ticks = marketPriceTicks(points);
		expect(ticks).toHaveLength(5);
		expect(ticks[0]).toBeGreaterThan(130);
		expect(ticks[4]).toBeLessThan(100);
		expect(ticks).toEqual([...ticks].sort((left, right) => right - left));
		expect(formatMarketPrice(600.25)).toBe('$600.25');
		expect(formatMarketPercent(1.234)).toBe('+1.23%');
		expect(formatMarketPercent(-1.234)).toBe('−1.23%');
		expect(formatMarketPercent(null)).toBe('—');
	});
});

describe('market price chart UI', () => {
	it('renders the localized price section on its own Markets page without Zeact', () => {
		const expected: Array<[Locale, string, string, string]> = [
			['en', 'Markets', 'Market prices', 'Loading prices…'],
			['zh', '市场', '市场价格', '正在载入价格…'],
			['fr', 'Marchés', 'Cours du marché', 'Chargement des cours…'],
		];
		for (const [locale, pageTitle, title, loading] of expected) {
			const html = renderToStaticMarkup(<MarketsPage locale={locale} />);
			expect(html).toContain('class="markets-page"');
			expect(html).toContain(`<h1 id="markets-title" class="sr-only">${pageTitle}</h1>`);
			expect(html).toContain('class="market-price"');
			expect(html).toContain(`<h2 id="market-price-title">${title}</h2>`);
			expect(html).toContain(loading);
			expect(html).toContain('>QQQ</button>');
			expect(html).toContain('>SPY</button>');
			expect(html).toContain('>NVDA</button>');
			expect(html).toContain('aria-pressed="true"');
			expect(html).not.toContain('zeact');
			expect(html).not.toContain('Aside Markets');
			expect(html).not.toContain('Daily closes for SPY');
			expect(html).not.toContain('<figure class="chart-entry">');
		}
	});

	it('keeps the static Charts page separate from Market prices', () => {
		const html = renderToStaticMarkup(<ChartsPage locale="en" />);
		expect(html).toContain('<h1 id="charts-title" class="sr-only">Charts</h1>');
		expect(html).not.toContain('class="market-price"');
		expect(html.match(/<figure class="chart-entry">/g)).toHaveLength(5);
	});
});
