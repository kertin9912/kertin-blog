import { describe, expect, it } from 'vitest';
import { localizedRoute, parseRoute, routePath } from '../src/client/lib/routes';

describe("Kertin's blog routes", () => {
	it('defaults to English and puts Chinese under /zh', () => {
		expect(parseRoute('/')).toEqual({ locale: 'en', page: 'home' });
		expect(parseRoute('/zh')).toEqual({ locale: 'zh', page: 'home' });
		expect(parseRoute('/essays/before-the-storm')).toEqual({ locale: 'en', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/zh/essays/before-the-storm/')).toEqual({ locale: 'zh', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/about')).toEqual({ locale: 'en', page: 'not-found' });
		expect(parseRoute('/zh/about')).toEqual({ locale: 'zh', page: 'not-found' });
	});

	it('keeps old /en URLs readable as an English alias', () => {
		expect(parseRoute('/en')).toEqual({ locale: 'en', page: 'home' });
		expect(parseRoute('/en/essays/before-the-storm')).toEqual({ locale: 'en', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/en/whatever')).toEqual({ locale: 'en', page: 'not-found' });
	});

	it('builds canonical URLs for a language toggle', () => {
		expect(routePath('en', 'home')).toBe('/');
		expect(routePath('zh', 'home')).toBe('/zh');
		expect(routePath('en', 'essay', 'before-the-storm')).toBe('/essays/before-the-storm');
		expect(routePath('zh', 'essay', 'before-the-storm')).toBe('/zh/essays/before-the-storm');
		expect(localizedRoute({ locale: 'en', page: 'essay', slug: 'before-the-storm' }, 'zh')).toBe('/zh/essays/before-the-storm');
		expect(localizedRoute({ locale: 'zh', page: 'essay', slug: 'before-the-storm' }, 'en')).toBe('/essays/before-the-storm');
	});
});
