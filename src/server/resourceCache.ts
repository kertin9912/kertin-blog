const CACHE_NAME = 'kertin-resource';
const STALE_RETRY_MS = 2 * 60 * 1000;
const CACHE_RETENTION_SECONDS = 7 * 24 * 60 * 60;

type CacheEnvelope<T> = { checkedAt: number; data: T };

async function openMacroCache(): Promise<Cache | null> {
	if (typeof caches === 'undefined') return null;
	try {
		return await caches.open(CACHE_NAME);
	} catch {
		return null;
	}
}

async function putEnvelope<T>(cache: Cache | null, request: Request, envelope: CacheEnvelope<T>) {
	if (!cache) return;
	try {
		await cache.put(request, new Response(JSON.stringify(envelope), {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': `public, max-age=${CACHE_RETENTION_SECONDS}`,
			},
		}));
	} catch {
		// The cache is an optimization; the live response is still valid.
	}
}

/**
 * Serves a validated remote snapshot from the Worker cache. Fresh entries are
 * returned directly. If the upstream fails, the last entry is retained with
 * `stale: true`, and retries are throttled so an outage does not hammer the source.
 */
export async function loadCachedResource<T extends { stale?: boolean }>(
	key: string,
	freshSeconds: number,
	load: () => Promise<T>,
): Promise<T> {
	const cache = await openMacroCache();
	const request = new Request(`https://kertin-blog.invalid/resource/${key}`);
	let entry: CacheEnvelope<T> | null = null;
	if (cache) {
		try {
			const hit = await cache.match(request);
			if (hit) entry = await hit.json<CacheEnvelope<T>>().catch(() => null);
		} catch {
			entry = null;
		}
	}

	const now = Date.now();
	if (entry?.data && Number.isFinite(entry.checkedAt)) {
		const age = now - entry.checkedAt;
		if (entry.data.stale === true) {
			if (age >= 0 && age < STALE_RETRY_MS) return { ...entry.data, stale: true };
		} else if (age >= 0 && age < freshSeconds * 1000) {
			return entry.data;
		}
	}

	try {
		const data = await load();
		const fresh: CacheEnvelope<T> = { checkedAt: Date.now(), data: { ...data, stale: false } };
		await putEnvelope(cache, request, fresh);
		return fresh.data;
	} catch (error) {
		if (entry?.data) {
			const stale: T = { ...entry.data, stale: true };
			await putEnvelope(cache, request, { checkedAt: Date.now(), data: stale });
			return stale;
		}
		throw error;
	}
}

export async function readTextLimited(response: Response, maxBytes: number): Promise<string> {
	if (!response.body) throw new Error('The source returned no body.');
	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	const parts: string[] = [];
	let size = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > maxBytes) {
			await reader.cancel();
			throw new Error('The source response is too large.');
		}
		parts.push(decoder.decode(value, { stream: true }));
	}
	parts.push(decoder.decode());
	return parts.join('');
}
