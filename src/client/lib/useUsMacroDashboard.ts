import { useEffect, useState } from 'react';
import {
	US_MACRO_METRICS,
	type UsMacroDashboardData,
} from '../../shared/usMacro';

function isUsMacroPayload(value: unknown): value is UsMacroDashboardData {
	if (!value || typeof value !== 'object') return false;
	const payload = value as Partial<UsMacroDashboardData>;
	if (payload.source !== 'FRED' || typeof payload.fetchedAt !== 'string' || typeof payload.latestObservation !== 'string') return false;
	if (!Array.isArray(payload.metrics) || payload.metrics.length !== US_MACRO_METRICS.length) return false;
	const validMetric = (metric: unknown, index: number) => {
		if (!metric || typeof metric !== 'object') return false;
		const item = metric as UsMacroDashboardData['metrics'][number];
		return item.id === US_MACRO_METRICS[index]?.id
			&& Boolean(item.latest)
			&& typeof item.latest.date === 'string'
			&& typeof item.latest.value === 'number'
			&& Number.isFinite(item.latest.value)
			&& (item.previous === null || Boolean(item.previous))
			&& Array.isArray(item.history)
			&& item.history.length > 0
			&& item.history.every((point) => Boolean(point)
				&& typeof point.date === 'string'
				&& typeof point.value === 'number'
				&& Number.isFinite(point.value));
	};
	return payload.metrics.every(validMetric);
}

export function useUsMacroDashboard() {
	const [data, setData] = useState<UsMacroDashboardData | null>(null);
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		setData(null);
		setLoading(true);
		setFailed(false);
		const controller = new AbortController();
		let active = true;
		fetch('/api/market/us-macro', {
			signal: controller.signal,
			headers: { Accept: 'application/json' },
		})
			.then(async (response) => {
				if (!response.ok) throw new Error(`U.S. macro dashboard request failed with ${response.status}.`);
				return await response.json() as unknown;
			})
			.then((payload) => {
				if (!active) return;
				if (!isUsMacroPayload(payload)) throw new Error('The U.S. macro dashboard response was incomplete.');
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
	}, [attempt]);

	const retry = () => {
		setData(null);
		setFailed(false);
		setLoading(true);
		setAttempt((value) => value + 1);
	};

	return { data, loading, failed, retry };
}
