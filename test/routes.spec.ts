import { describe, expect, it } from 'vitest';
import { isMarketsPage, localizedRoute, parseRoute, routePath } from '../src/client/lib/routes';

describe("Kertin's blog routes", () => {
	it('defaults to English and supports /zh and /fr prefixes', () => {
		expect(parseRoute('/')).toEqual({ locale: 'en', page: 'home' });
		expect(parseRoute('/zh')).toEqual({ locale: 'zh', page: 'home' });
		expect(parseRoute('/fr')).toEqual({ locale: 'fr', page: 'home' });
		expect(parseRoute('/essays/before-the-storm')).toEqual({ locale: 'en', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/zh/essays/before-the-storm/')).toEqual({ locale: 'zh', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/fr/essays/before-the-storm')).toEqual({ locale: 'fr', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/charts')).toEqual({ locale: 'en', page: 'charts' });
		expect(parseRoute('/charts/')).toEqual({ locale: 'en', page: 'charts' });
		expect(parseRoute('/zh/charts')).toEqual({ locale: 'zh', page: 'charts' });
		expect(parseRoute('/fr/charts/')).toEqual({ locale: 'fr', page: 'charts' });
		expect(parseRoute('/markets')).toEqual({ locale: 'en', page: 'markets' });
		expect(parseRoute('/zh/markets')).toEqual({ locale: 'zh', page: 'markets' });
		expect(parseRoute('/fr/markets/')).toEqual({ locale: 'fr', page: 'markets' });
		expect(parseRoute('/markets/macro')).toEqual({ locale: 'en', page: 'markets-macro' });
		expect(parseRoute('/markets/macro/')).toEqual({ locale: 'en', page: 'markets-macro' });
		expect(parseRoute('/zh/markets/macro')).toEqual({ locale: 'zh', page: 'markets-macro' });
		expect(parseRoute('/fr/markets/macro/')).toEqual({ locale: 'fr', page: 'markets-macro' });
		expect(parseRoute('/markets/major-companies')).toEqual({ locale: 'en', page: 'markets-major-companies' });
		expect(parseRoute('/markets/major-companies/')).toEqual({ locale: 'en', page: 'markets-major-companies' });
		expect(parseRoute('/zh/markets/major-companies')).toEqual({ locale: 'zh', page: 'markets-major-companies' });
		expect(parseRoute('/fr/markets/major-companies/')).toEqual({ locale: 'fr', page: 'markets-major-companies' });
		expect(parseRoute('/markets/strategy-b')).toEqual({ locale: 'en', page: 'not-found' });
		expect(parseRoute('/about')).toEqual({ locale: 'en', page: 'about' });
		expect(parseRoute('/about/')).toEqual({ locale: 'en', page: 'about' });
		expect(parseRoute('/zh/about')).toEqual({ locale: 'zh', page: 'about' });
		expect(parseRoute('/fr/about/')).toEqual({ locale: 'fr', page: 'about' });
		expect(parseRoute('/fed-sentiment')).toEqual({ locale: 'en', page: 'fed-sentiment' });
		expect(parseRoute('/fed-sentiment/')).toEqual({ locale: 'en', page: 'fed-sentiment' });
		expect(parseRoute('/zh/fed-sentiment')).toEqual({ locale: 'zh', page: 'fed-sentiment' });
		expect(parseRoute('/fr/fed-sentiment/')).toEqual({ locale: 'fr', page: 'fed-sentiment' });
		expect(parseRoute('/studio')).toEqual({ locale: 'en', page: 'studio' });
		expect(parseRoute('/studio/')).toEqual({ locale: 'en', page: 'studio' });
		expect(parseRoute('/zh/studio')).toEqual({ locale: 'zh', page: 'studio' });
	});

	it('no longer treats /ja as a locale', () => {
		expect(parseRoute('/ja')).toEqual({ locale: 'en', page: 'not-found' });
		expect(parseRoute('/ja/charts')).toEqual({ locale: 'en', page: 'not-found' });
		expect(parseRoute('/ja/markets')).toEqual({ locale: 'en', page: 'not-found' });
		expect(parseRoute('/ja/essays/before-the-storm')).toEqual({ locale: 'en', page: 'not-found' });
		expect(parseRoute('/ja/about')).toEqual({ locale: 'en', page: 'not-found' });
	});

	it('keeps old /en URLs readable as an English alias', () => {
		expect(parseRoute('/en')).toEqual({ locale: 'en', page: 'home' });
		expect(parseRoute('/en/essays/before-the-storm')).toEqual({ locale: 'en', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/en/charts')).toEqual({ locale: 'en', page: 'charts' });
		expect(parseRoute('/en/markets/macro')).toEqual({ locale: 'en', page: 'markets-macro' });
		expect(parseRoute('/en/markets/major-companies')).toEqual({ locale: 'en', page: 'markets-major-companies' });
		expect(parseRoute('/en/about')).toEqual({ locale: 'en', page: 'about' });
		expect(parseRoute('/en/fed-sentiment')).toEqual({ locale: 'en', page: 'fed-sentiment' });
		expect(parseRoute('/en/whatever')).toEqual({ locale: 'en', page: 'not-found' });
	});

	it('builds canonical URLs for a language toggle', () => {
		expect(routePath('en', 'home')).toBe('/');
		expect(routePath('zh', 'home')).toBe('/zh');
		expect(routePath('fr', 'home')).toBe('/fr');
		expect(routePath('en', 'charts')).toBe('/charts');
		expect(routePath('zh', 'charts')).toBe('/zh/charts');
		expect(routePath('fr', 'charts')).toBe('/fr/charts');
		expect(routePath('en', 'markets')).toBe('/markets');
		expect(routePath('zh', 'markets')).toBe('/zh/markets');
		expect(routePath('fr', 'markets')).toBe('/fr/markets');
		expect(routePath('en', 'markets-macro')).toBe('/markets/macro');
		expect(routePath('zh', 'markets-macro')).toBe('/zh/markets/macro');
		expect(routePath('fr', 'markets-macro')).toBe('/fr/markets/macro');
		expect(routePath('en', 'markets-major-companies')).toBe('/markets/major-companies');
		expect(routePath('zh', 'markets-major-companies')).toBe('/zh/markets/major-companies');
		expect(routePath('fr', 'markets-major-companies')).toBe('/fr/markets/major-companies');
		expect(routePath('en', 'about')).toBe('/about');
		expect(routePath('zh', 'about')).toBe('/zh/about');
		expect(routePath('fr', 'about')).toBe('/fr/about');
		expect(routePath('en', 'fed-sentiment')).toBe('/fed-sentiment');
		expect(routePath('zh', 'fed-sentiment')).toBe('/zh/fed-sentiment');
		expect(routePath('fr', 'fed-sentiment')).toBe('/fr/fed-sentiment');
		expect(routePath('en', 'studio')).toBe('/studio');
		expect(routePath('zh', 'studio')).toBe('/studio');
		expect(routePath('en', 'essay', 'before-the-storm')).toBe('/essays/before-the-storm');
		expect(routePath('zh', 'essay', 'before-the-storm')).toBe('/zh/essays/before-the-storm');
		expect(routePath('fr', 'essay', 'before-the-storm')).toBe('/fr/essays/before-the-storm');
		expect(localizedRoute({ locale: 'en', page: 'essay', slug: 'before-the-storm' }, 'fr')).toBe('/fr/essays/before-the-storm');
		expect(localizedRoute({ locale: 'zh', page: 'essay', slug: 'before-the-storm' }, 'en')).toBe('/essays/before-the-storm');
		expect(localizedRoute({ locale: 'fr', page: 'home' }, 'zh')).toBe('/zh');
		expect(localizedRoute({ locale: 'en', page: 'charts' }, 'fr')).toBe('/fr/charts');
		expect(localizedRoute({ locale: 'en', page: 'markets' }, 'fr')).toBe('/fr/markets');
		expect(localizedRoute({ locale: 'en', page: 'markets-macro' }, 'fr')).toBe('/fr/markets/macro');
		expect(localizedRoute({ locale: 'zh', page: 'markets-major-companies' }, 'en')).toBe('/markets/major-companies');
		expect(localizedRoute({ locale: 'en', page: 'about' }, 'fr')).toBe('/fr/about');
		expect(localizedRoute({ locale: 'en', page: 'fed-sentiment' }, 'zh')).toBe('/zh/fed-sentiment');
	});

	it('treats the three Markets pages as one navigation section', () => {
		for (const page of ['markets', 'markets-macro', 'markets-major-companies'] as const) {
			expect(isMarketsPage(page)).toBe(true);
		}
		for (const page of ['home', 'charts', 'about', 'not-found'] as const) {
			expect(isMarketsPage(page)).toBe(false);
		}
	});
});
