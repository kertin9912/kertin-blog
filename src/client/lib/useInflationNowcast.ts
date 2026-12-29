import { useEffect, useRef, useState } from 'react';
import {
	INFLATION_MEASURES,
	type InflationMode,
	type InflationNowcastData,
} from '../../shared/macro';

function isInflationPayload(value: unknown, mode: InflationMode): value is InflationNowcastData {
	if (!value || typeof value !== 'object') return false;
	const payload = value as Partial<InflationNowcastData>;
	if (payload.mode !== mode || typeof payload.target !== 'string' || typeof payload.updated !== 'string') return false;
	const metrics = payload.metrics;
	if (!Array.isArray(metrics) || metrics.length !== INFLATION_MEASURES.length) return false;
	return metrics.every((metric, index) => Boolean(metric)
		&& metric.measure === INFLATION_MEASURES[index]
		&& Array.isArray(metric.history));
}

export function useInflationNowcast(mode: InflationMode) {
	const cache = useRef<Partial<Record<InflationMode, InflationNowcastData>>>({});
	const [data, setData] = useState<InflationNowcastData | null>(null);
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		const cached = cache.current[mode];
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
		fetch(`/api/market/inflation?mode=${encodeURIComponent(mode)}`, {
			signal: controller.signal,
			headers: { Accept: 'application/json' },
		})
			.then(async (response) => {
				if (!response.ok) throw new Error(`Inflation request failed with ${response.status}.`);
				return await response.json() as unknown;
			})
			.then((payload) => {
				if (!active) return;
				if (!isInflationPayload(payload, mode)) throw new Error('The inflation response was incomplete.');
				cache.current[mode] = payload;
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
	}, [mode, attempt]);

	const retry = () => {
		delete cache.current[mode];
		setData(null);
		setFailed(false);
		setLoading(true);
		setAttempt((value) => value + 1);
	};

	return { data: data?.mode === mode ? data : null, loading, failed, retry };
}
