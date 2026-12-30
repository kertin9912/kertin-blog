import { useEffect, useState } from 'react';
import {
	isMarketCalendarData,
	isMarketEventsData,
	type MarketCalendarData,
	type MarketEventsData,
} from '../../shared/marketPulse';

function useMarketResource<T>(path: string, isPayload: (value: unknown) => value is T) {
	const [data, setData] = useState<T | null>(null);
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		setData(null);
		setLoading(true);
		setFailed(false);
		const controller = new AbortController();
		let active = true;
		fetch(path, {
			signal: controller.signal,
			headers: { Accept: 'application/json' },
		})
			.then(async (response) => {
				if (!response.ok) throw new Error(`Market pulse request failed with ${response.status}.`);
				return await response.json() as unknown;
			})
			.then((payload) => {
				if (!active) return;
				if (!isPayload(payload)) throw new Error('The market pulse response was incomplete.');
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
	}, [path, attempt, isPayload]);

	const retry = () => {
		setData(null);
		setFailed(false);
		setLoading(true);
		setAttempt((value) => value + 1);
	};

	return { data, loading, failed, retry };
}

export function useMarketSessions() {
	return useMarketResource<MarketCalendarData>('/api/market/sessions', isMarketCalendarData);
}

export function useMarketEvents() {
	return useMarketResource<MarketEventsData>('/api/market/events', isMarketEventsData);
}
