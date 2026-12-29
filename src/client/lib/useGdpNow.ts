import { useEffect, useState } from 'react';
import type { GdpNowData } from '../../shared/macro';

function isGdpNowPayload(value: unknown): value is GdpNowData {
	if (!value || typeof value !== 'object') return false;
	const payload = value as Partial<GdpNowData>;
	return typeof payload.value === 'number'
		&& Number.isFinite(payload.value)
		&& typeof payload.quarter === 'string'
		&& typeof payload.updated === 'string'
		&& Array.isArray(payload.history)
		&& payload.history.every((point) => Boolean(point)
			&& typeof point.date === 'string'
			&& typeof point.value === 'number'
			&& Number.isFinite(point.value));
}

export function useGdpNow() {
	const [data, setData] = useState<GdpNowData | null>(null);
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		setData(null);
		setLoading(true);
		setFailed(false);
		const controller = new AbortController();
		let active = true;
		fetch('/api/market/gdpnow', {
			signal: controller.signal,
			headers: { Accept: 'application/json' },
		})
			.then(async (response) => {
				if (!response.ok) throw new Error(`GDPNow request failed with ${response.status}.`);
				return await response.json() as unknown;
			})
			.then((payload) => {
				if (!active) return;
				if (!isGdpNowPayload(payload)) throw new Error('The GDPNow response was incomplete.');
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
