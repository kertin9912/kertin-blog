import { useEffect, useRef, useState } from 'react';
import type { MarketChartData, MarketContext, MarketSymbol } from '../../shared/marketChart';

function nullableNumber(value: unknown) {
	return value === null || (typeof value === 'number' && Number.isFinite(value));
}

function contextReturn(value: unknown) {
	if (!value || typeof value !== 'object') return false;
	const item = value as { percent?: unknown; days?: unknown };
	return nullableNumber(item.percent) && nullableNumber(item.days);
}

function isMarketContext(value: unknown): value is MarketContext {
	if (!value || typeof value !== 'object') return false;
	const context = value as Partial<MarketContext>;
	return nullableNumber(context.athPrice)
		&& (context.athDate === null || typeof context.athDate === 'string')
		&& nullableNumber(context.daysSinceAth)
		&& nullableNumber(context.drawdownPercent)
		&& contextReturn(context.warsh)
		&& contextReturn(context.trumpSecondTerm);
}

export function useMarketChart(symbol: MarketSymbol) {
	const cache = useRef<Partial<Record<MarketSymbol, MarketChartData>>>({});
	const [data, setData] = useState<MarketChartData | null>(null);
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		const cached = cache.current[symbol];
		if (cached) {
			setData(cached);
			setLoading(false);
			setFailed(false);
			return;
		}
		setData(null);
		setLoading(true);
		setFailed(false);
		const controller = new AbortController();
		let active = true;
		fetch(`/api/market/chart?symbol=${encodeURIComponent(symbol)}`, {
			signal: controller.signal,
			headers: { Accept: 'application/json' },
		})
			.then(async (response) => {
				if (!response.ok) throw new Error(`Price request failed with ${response.status}.`);
				return await response.json() as MarketChartData;
			})
			.then((payload) => {
				if (!active) return;
				if (!payload || payload.symbol !== symbol || !Array.isArray(payload.points) || payload.points.length === 0 || !isMarketContext(payload.context)) {
					throw new Error('The price response was incomplete.');
				}
				cache.current[symbol] = payload;
				setData(payload);
				setLoading(false);
			})
			.catch((reason) => {
				if (!active || (reason instanceof DOMException && reason.name === 'AbortError')) return;
				setFailed(true);
				setLoading(false);
			});
		return () => {
			active = false;
			controller.abort();
		};
	}, [symbol, attempt]);

	const retry = () => {
		delete cache.current[symbol];
		setData(null);
		setFailed(false);
		setAttempt((value) => value + 1);
	};

	return { data, loading, failed, retry };
}
