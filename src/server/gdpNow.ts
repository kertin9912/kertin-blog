import type { GdpNowData, MacroPoint } from '../shared/macro';
import { loadCachedResource, readTextLimited } from './resourceCache';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CACHE_SECONDS = 30 * 60;
const MAX_RESPONSE_BYTES = 8 * 1024 * 1024;
const SOURCE_URL = 'https://www.atlantafed.org/research-and-data/data/gdpnow';
const VALUE_PATTERN = /<p[^>]*\bclass="[^"]*\bdata-value\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i;

export type ParsedGdpNow = {
	value: number;
	quarter: string;
	updated: string;
	nextUpdate: string | null;
	history: MacroPoint[];
};

function stripHtml(html: string) {
	return html
		.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
		.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;|&#160;/gi, ' ')
		.replace(/&amp;/gi, '&')
		.replace(/\s+/g, ' ')
		.trim();
}

function toIsoDate(value: string): string | null {
	const match = /^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/.exec(value.trim());
	if (!match) return null;
	const month = MONTHS.indexOf(match[1] ?? '');
	if (month < 0) return null;
	const day = Number(match[2]);
	const year = Number(match[3]);
	const date = new Date(Date.UTC(year, month, day));
	if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
	return date.toISOString().slice(0, 10);
}

function isoFromShortDate(value: string): string | null {
	const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
	if (!match) return null;
	const month = Number(match[1]);
	const day = Number(match[2]);
	const year = Number(match[3]);
	const date = new Date(Date.UTC(year, month - 1, day));
	if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
	return date.toISOString().slice(0, 10);
}

function quarterOf(value: string): string | null {
	const match = /^(\d{1,2})\/\d{1,2}\/(\d{4})$/.exec(value.trim());
	if (!match) return null;
	const month = Number(match[1]);
	const quarter = month === 3 ? 1 : month === 6 ? 2 : month === 9 ? 3 : month === 12 ? 4 : 0;
	return quarter ? `${match[2]}:Q${quarter}` : null;
}

function readArray(html: string, name: string): unknown[] | null {
	const match = new RegExp(`var\\s+${name}\\s*=\\s*(\\[[^\\n]*?\\]);`).exec(html);
	if (!match?.[1]) return null;
	try {
		const value: unknown = JSON.parse(match[1]);
		return Array.isArray(value) ? value : null;
	} catch {
		return null;
	}
}

function readHistory(html: string, quarter: string, displayedValue: number): MacroPoint[] {
	const quarters = readArray(html, 'forecastQuarters');
	const dates = readArray(html, 'forecastDates_change');
	const values = readArray(html, 'gdpForecast_change');
	if (!quarters || !dates || !values) return [];
	if (quarters.length !== dates.length || values.length !== dates.length || values.length > 5000) return [];

	const start = quarters.findIndex((value) => typeof value === 'string' && quarterOf(value) === quarter);
	if (start < 0) return [];
	let end = start;
	while (end < quarters.length && typeof quarters[end] === 'string' && quarterOf(quarters[end] as string) === quarter) end += 1;

	const points = new Map<string, number>();
	for (let index = start; index < end; index += 1) {
		const value = values[index];
		const date = dates[index];
		if (typeof value !== 'number' || !Number.isFinite(value) || typeof date !== 'string') continue;
		const iso = isoFromShortDate(date);
		if (iso) points.set(iso, value);
	}
	const history = [...points].map(([date, value]) => ({ date, value })).sort((left, right) => left.date.localeCompare(right.date)).slice(-60);
	if (history.length === 0) return [];
	if (Math.abs(history.at(-1)!.value - displayedValue) > 0.06) return [];
	return history;
}

/**
 * Reads the latest GDPNow card and the current quarter's forecast path from
 * the official Atlanta Fed page. The displayed estimate is authoritative; the
 * embedded chart arrays only supply history when they agree with that card.
 */
export function parseGdpNow(html: string): ParsedGdpNow {
	const valueMatch = VALUE_PATTERN.exec(html);
	if (!valueMatch) throw new Error('The GDPNow page did not include a latest estimate.');
	const rawValue = stripHtml(valueMatch[1]).replace(/,/g, '');
	const numberMatch = /[−-]?\d+(?:\.\d+)?/.exec(rawValue);
	if (!numberMatch) throw new Error('The GDPNow estimate was not numeric.');
	const value = Number(numberMatch[0].replace('−', '-'));
	if (!Number.isFinite(value) || Math.abs(value) > 100) throw new Error('The GDPNow estimate was not numeric.');

	const after = stripHtml(html.slice(valueMatch.index + valueMatch[0].length, valueMatch.index + valueMatch[0].length + 8000));
	const quarterMatch = /GDPNow Estimate for (\d{4}):Q([1-4])/.exec(after);
	if (!quarterMatch) throw new Error('The GDPNow quarter was missing.');
	const quarter = `${quarterMatch[1]}:Q${quarterMatch[2]}`;
	const updatedText = /Updated:\s*([A-Za-z]+ \d{1,2}, \d{4})/.exec(after)?.[1];
	const updated = updatedText ? toIsoDate(updatedText) : null;
	if (!updated) throw new Error('The GDPNow update date was missing.');
	const nextText = /Next update:\s*([A-Za-z]+ \d{1,2}, \d{4})/.exec(after)?.[1];
	const nextUpdate = nextText ? toIsoDate(nextText) : null;

	return { value, quarter, updated, nextUpdate, history: readHistory(html, quarter, value) };
}

export async function loadGdpNow(): Promise<GdpNowData> {
	return loadCachedResource<GdpNowData>('gdpnow/v1', CACHE_SECONDS, async () => {
		const response = await fetch(SOURCE_URL, {
			headers: { Accept: 'text/html' },
			signal: AbortSignal.timeout(25_000),
		});
		if (!response.ok) throw new Error(`The Atlanta Fed responded with ${response.status}.`);
		const html = await readTextLimited(response, MAX_RESPONSE_BYTES);
		const parsed = parseGdpNow(html);
		return { ...parsed, fetchedAt: new Date().toISOString(), source: 'Atlanta Fed' as const };
	});
}
