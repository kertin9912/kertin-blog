import { useEffect, useState } from 'react';
import {
	isFinanceMediaSource,
	type FinanceMediaData,
} from '../../shared/financeMedia';

function isFinanceMediaPayload(value: unknown): value is FinanceMediaData {
	if (!value || typeof value !== 'object') return false;
	const payload = value as Partial<FinanceMediaData>;
	if (!Array.isArray(payload.items) || typeof payload.total !== 'number') return false;
	return payload.items.every((item) => Boolean(item)
		&& typeof item.id === 'string'
		&& typeof item.source === 'string'
		&& isFinanceMediaSource(item.source)
		&& typeof item.url === 'string'
		&& item.url.startsWith('/media/finance/')
		&& Number.isInteger(item.width)
		&& item.width > 0
		&& Number.isInteger(item.height)
		&& item.height > 0
		&& typeof item.occurredAt === 'string'
		&& Number.isFinite(Date.parse(item.occurredAt)));
}

export function useFinanceMedia() {
	const [data, setData] = useState<FinanceMediaData | null>(null);
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		setLoading(true);
		setFailed(false);
		const controller = new AbortController();
		let active = true;
		fetch('/api/charts/finance-media', {
			signal: controller.signal,
			headers: { Accept: 'application/json' },
		})
			.then(async (response) => {
				if (!response.ok) throw new Error(`Finance media request failed with ${response.status}.`);
				return await response.json() as unknown;
			})
			.then((payload) => {
				if (!active) return;
				if (!isFinanceMediaPayload(payload)) throw new Error('The finance media response was incomplete.');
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
		setFailed(false);
		setLoading(true);
		setAttempt((value) => value + 1);
	};

	return { data, loading, failed, retry };
}
