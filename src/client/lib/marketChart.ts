import type { MarketPricePoint } from '../../shared/marketChart';
import { HTML_LANG, type Locale } from './locale';

export const MARKET_RANGES = ['1M', '6M', 'YTD', '1Y', '5Y'] as const;
export type MarketRange = (typeof MARKET_RANGES)[number];

const RANGE_MONTHS: Record<Exclude<MarketRange, 'YTD'>, number> = {
	'1M': 1,
	'6M': 6,
	'1Y': 12,
	'5Y': 60,
};

export function filterMarketRange(points: MarketPricePoint[], range: MarketRange) {
	if (points.length === 0) return [];
	const latest = points[points.length - 1]!.date;
	if (range === 'YTD') {
		const yearStart = `${latest.slice(0, 4)}-01-01`;
		const filtered = points.filter((point) => point.date >= yearStart);
		return filtered.length > 0 ? filtered : points.slice(-1);
	}
	const [year, month, day] = latest.split('-').map(Number);
	if (!year || !month || !day) return points;
	const start = new Date(Date.UTC(year, month - 1 - RANGE_MONTHS[range], 1));
	const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
	start.setUTCDate(Math.min(day, lastDay));
	const startDate = start.toISOString().slice(0, 10);
	const filtered = points.filter((point) => point.date >= startDate);
	return filtered.length > 0 ? filtered : points.slice(-1);
}

export function marketPerformance(points: MarketPricePoint[]) {
	if (points.length < 2) return null;
	const first = points[0]!.close;
	const last = points[points.length - 1]!.close;
	if (!Number.isFinite(first) || !Number.isFinite(last) || first <= 0) return null;
	return (last / first - 1) * 100;
}

export function marketDailyMove(points: MarketPricePoint[]) {
	if (points.length < 2) return null;
	const previous = points[points.length - 2]!.close;
	const latest = points[points.length - 1]!.close;
	if (!Number.isFinite(previous) || !Number.isFinite(latest) || previous <= 0) return null;
	return {
		change: latest - previous,
		percent: (latest / previous - 1) * 100,
	};
}

export function marketPriceTicks(points: MarketPricePoint[]) {
	if (points.length === 0) return [];
	const closes = points.map((point) => point.close).filter((value) => Number.isFinite(value));
	if (closes.length === 0) return [];
	const low = Math.min(...closes);
	const high = Math.max(...closes);
	const span = high - low;
	const padding = span > 0 ? span * 0.06 : Math.max(high * 0.01, 0.5);
	const bottom = low - padding;
	const top = high + padding;
	return Array.from({ length: 5 }, (_, index) => top - ((top - bottom) * index) / 4);
}

export function marketAxisIndexes(count: number, tickCount = 5) {
	if (count <= 1) return [0];
	return [...new Set(Array.from({ length: tickCount }, (_, index) => Math.round((index * (count - 1)) / (tickCount - 1))))];
}

const USD = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

export function formatMarketPrice(value: number) {
	return Number.isFinite(value) ? USD.format(value) : '—';
}

export function formatMarketDate(isoDate: string, locale: Locale) {
	const intlLocale = locale === 'en' ? 'en-US' : locale === 'fr' ? 'fr-FR' : HTML_LANG[locale];
	return new Intl.DateTimeFormat(intlLocale, {
		year: 'numeric',
		month: locale === 'zh' ? 'long' : 'short',
		day: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatMarketPercent(value: number | null | undefined) {
	if (value === null || value === undefined || !Number.isFinite(value)) return '—';
	const sign = value > 0 ? '+' : value < 0 ? '−' : '';
	return `${sign}${Math.abs(value).toFixed(2)}%`;
}

export function marketDirection(value: number | null | undefined) {
	if (value === null || value === undefined || value === 0) return 'flat' as const;
	return value > 0 ? 'up' as const : 'down' as const;
}

export function formatMarketAxisDate(isoDate: string, locale: Locale, range: MarketRange) {
	const intlLocale = locale === 'en' ? 'en-US' : locale === 'fr' ? 'fr-FR' : HTML_LANG[locale];
	const longRange = range === '1Y' || range === '5Y';
	return new Intl.DateTimeFormat(intlLocale, {
		month: 'short',
		...(longRange ? { year: 'numeric' as const } : { day: 'numeric' as const }),
		timeZone: 'UTC',
	}).format(new Date(`${isoDate}T00:00:00Z`));
}
