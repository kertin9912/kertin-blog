import type { Locale } from '../lib/locale';

const bodies = import.meta.glob<string>('../../../content/essays/*.md', { query: '?raw', import: 'default' });
const pending = new Map<string, Promise<string>>();

/** Loads one locale of one static essay. The full archive never enters the initial bundle. */
export function loadEssayBody(slug: string, locale: Locale): Promise<string> {
	const key = `../../../content/essays/${slug}.${locale}.md`;
	const load = bodies[key];
	if (!load) return Promise.reject(new Error(`Missing ${locale} body for essay "${slug}".`));
	let request = pending.get(key);
	if (!request) {
		request = load();
		pending.set(key, request);
		request.catch(() => pending.delete(key));
	}
	return request;
}
