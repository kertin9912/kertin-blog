import { useEffect, useState } from 'react';
import { FED_SCHEMA, type FedPayload } from '../../shared/fedSentiment';
import type { Locale } from './locale';

export function useFedSentiment(locale: Locale) {
	const [attempt, setAttempt] = useState(0);
	const [data, setData] = useState<FedPayload | null>(null);
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		const controller = new AbortController();
		let active = true;
		setLoading(true);
		setFailed(false);
		setData(null);
		fetch(`/api/fed-sentiment?locale=${locale}&v=${encodeURIComponent(FED_SCHEMA)}`, {
			headers: { Accept: 'application/json' },
			signal: controller.signal,
		})
			.then(async (response) => {
				if (!response.ok) throw new Error(`HTTP ${response.status}`);
				return await response.json() as FedPayload;
			})
			.then((payload) => {
				if (!active) return;
				if (!payload || !Array.isArray(payload.signals)) throw new Error('Invalid payload');
				setData(payload);
			})
			.catch(() => {
				if (active && !controller.signal.aborted) setFailed(true);
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
			controller.abort();
		};
	}, [locale, attempt]);

	return { data, loading, failed, retry: () => setAttempt((value) => value + 1) };
}
