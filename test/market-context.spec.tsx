import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MarketContextPanel from '../src/client/components/MarketContextPanel';
import { formatMarketDate } from '../src/client/lib/marketChart';
import type { MarketContext } from '../src/shared/marketChart';

const context: MarketContext = {
	athPrice: 762.86,
	athDate: '2026-10-06',
	daysSinceAth: 84,
	drawdownPercent: -11.55,
	warsh: { percent: -5.57, days: 221 },
	trumpSecondTerm: { percent: 29.32, days: 708 },
};

describe('market context', () => {
	it('formats calendar dates in the compact market register', () => {
		expect(formatMarketDate('2026-10-06', 'en')).toBe('Oct 6, 2026');
		expect(formatMarketDate('2026-10-06', 'zh')).toContain('2026年10月6日');
		expect(formatMarketDate('2026-10-06', 'fr')).toContain('2026');
	});

	it('renders the Aside-style ATH and leadership-tenure lines', () => {
		const html = renderToStaticMarkup(<MarketContextPanel context={context} symbol="QQQ" locale="en" />);
		expect(html).toContain('QQQ DRAWDOWN FROM ATH');
		expect(html).toContain('−11.55%');
		expect(html).toContain('ATH $762.86 · Oct 6, 2026 · 84 days ago');
		expect(html).toContain('aria-valuenow="-11.55"');
		expect(html).toContain('width:11.55%');
		expect(html).toContain('Return since Warsh took office');
		expect(html).toContain('May 22, 2026 · 221 days · previous trading close');
		expect(html).toContain('−5.57%');
		expect(html).toContain('second term started');
		expect(html).toContain('Jan 20, 2025 · 708 days · previous trading close');
		expect(html).toContain('+29.32%');
	});

	it('localizes the same context in Chinese and French', () => {
		const zh = renderToStaticMarkup(<MarketContextPanel context={context} symbol="QQQ" locale="zh" />);
		expect(zh).toContain('QQQ 距 ATH 回撤');
		expect(zh).toContain('ATH $762.86 · 2026年10月6日 · 84 天前');
		expect(zh).toContain('Warsh 就任以来回报');
		expect(zh).toContain('2026年5月22日 · 221 天 · 前一交易日收盘');
		const fr = renderToStaticMarkup(<MarketContextPanel context={context} symbol="QQQ" locale="fr" />);
		expect(fr).toContain('QQQ RECUL DEPUIS L’ATH');
		expect(fr).toContain('ATH $762.86');
		expect(fr).toContain('84 jours');
		expect(fr).toContain('Performance depuis l’investiture de Warsh');
		expect(fr).toContain('221 jours');
	});
});
