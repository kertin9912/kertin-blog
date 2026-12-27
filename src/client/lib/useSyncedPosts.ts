import { useEffect, useState } from 'react';
import type { Essay } from '../content';

/** Loads articles published from Aside. The bundled archive stays usable if this API is unavailable. */
export function useSyncedPosts() {
	const [posts, setPosts] = useState<Essay[]>([]);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		const controller = new AbortController();
		let active = true;
		fetch('/api/posts', { headers: { Accept: 'application/json' }, signal: controller.signal })
			.then((response) => {
				if (!response.ok) throw new Error(`Posts request failed: ${response.status}`);
				return response.json() as Promise<{ posts?: Essay[] }>;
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
	}, []);

	return { posts, loaded };
}
