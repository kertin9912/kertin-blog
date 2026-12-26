import { describe, expect, it } from 'vitest';
import { localizedRoute, parseRoute, pathWithStoredLocale, routePath, sectionHref } from '../src/client/lib/routes';

describe('Long View routes', () => {
	it('keeps Chinese and English pages under their own URLs', () => {
		expect(parseRoute('/')).toEqual({ locale: 'zh', page: 'home' });
		expect(parseRoute('/en')).toEqual({ locale: 'en', page: 'home' });
		expect(parseRoute('/essays/before-the-storm')).toEqual({ locale: 'zh', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/en/essays/before-the-storm/')).toEqual({ locale: 'en', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/en/about')).toEqual({ locale: 'en', page: 'about' });
		expect(parseRoute('/en/whatever')).toEqual({ locale: 'en', page: 'not-found' });
	});

	it('builds matching URLs for a language toggle', () => {
		expect(routePath('zh', 'home')).toBe('/');
		expect(routePath('en', 'home')).toBe('/en');
		expect(routePath('zh', 'essay', 'before-the-storm')).toBe('/essays/before-the-storm');
		expect(routePath('en', 'essay', 'before-the-storm')).toBe('/en/essays/before-the-storm');
		expect(localizedRoute({ locale: 'zh', page: 'essay', slug: 'before-the-storm' }, 'en')).toBe('/en/essays/before-the-storm');
		expect(sectionHref('en', 'letters')).toBe('/en#letters');
	});

	it('only sends the root path to English when that was the saved preference', () => {
		expect(pathWithStoredLocale('/', 'en')).toBe('/en');
		expect(pathWithStoredLocale('/', 'zh')).toBe('/');
		expect(pathWithStoredLocale('/about', 'en')).toBe('/about');
		expect(pathWithStoredLocale('/essays/before-the-storm', 'en')).toBe('/essays/before-the-storm');
	});
});
