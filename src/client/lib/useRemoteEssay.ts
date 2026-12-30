import { useEffect, useState } from 'react';
import type { EssayRecord } from '../content/catalog';

/** Loads one managed article with its full localized bodies on demand. */
export function useRemoteEssay(slug: string | null, enabled: boolean) {
	const [state, setState] = useState<{ key: string; essay: EssayRecord | null; failed: boolean }>({
		key: '',
		essay: null,
		failed: false,
	});

	useEffect(() => {
		if (!enabled || !slug) {
			setState({ key: '', essay: null, failed: false });
			return;
		}
		setState({ key: slug, essay: null, failed: false });
		const controller = new AbortController();
		let active = true;
		fetch(`/api/posts/${encodeURIComponent(slug)}`, {
			signal: controller.signal,
			headers: { Accept: 'application/json' },
		})
			.then(async (response) => {
				if (!response.ok) throw new Error(`Post request failed with ${response.status}.`);
				const payload = await response.json() as { post?: EssayRecord };
				if (!payload.post || payload.post.slug !== slug || !payload.post.content) {
					throw new Error('The post response was incomplete.');
				}
				return payload.post;
			})
			.then((essay) => {
				if (active) setState({ key: slug, essay, failed: false });
			})
			.catch(() => {
				if (active) setState({ key: slug, essay: null, failed: true });
			});
		return () => {
			active = false;
			controller.abort();
		};
	}, [slug, enabled]);

	return {
		essay: state.key === slug ? state.essay : null,
		failed: state.key === slug ? state.failed : false,
	};
}
