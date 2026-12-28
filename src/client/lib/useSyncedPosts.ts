import { useEffect, useState } from 'react';
import type { EssayRecord } from '../content/catalog';

/** Loads articles published from Aside. The bundled archive stays usable if this API is unavailable. */
export function useSyncedPosts(enabled = true) {
	const [posts, setPosts] = useState<EssayRecord[]>([]);
	const [loaded, setLoaded] = useState(!enabled);

	useEffect(() => {
		if (!enabled) {
			setLoaded(true);
			return;
		}
		setLoaded(false);
		const controller = new AbortController();
		let active = true;
		fetch('/api/posts', { headers: { Accept: 'application/json' }, signal: controller.signal })
			.then((response) => {
				if (!response.ok) throw new Error(`Posts request failed: ${response.status}`);
				return response.json() as Promise<{ posts?: EssayRecord[] }>;
			})
			.then((data) => {
				if (active && Array.isArray(data.posts)) setPosts(data.posts);
			})
			.catch(() => {
				// Static articles remain readable when sync storage or the API is unavailable.
			})
			.finally(() => {
				if (active) setLoaded(true);
			});
		return () => {
			active = false;
			controller.abort();
		};
	}, [enabled]);

	return { posts, loaded };
}
