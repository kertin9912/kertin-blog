import { describe, expect, it } from 'vitest';
import { localizedRoute, parseRoute, routePath } from '../src/client/lib/routes';

describe("Kertin's blog routes", () => {
	it('defaults to English and supports /zh, /fr and /ja prefixes', () => {
		expect(parseRoute('/')).toEqual({ locale: 'en', page: 'home' });
		expect(parseRoute('/zh')).toEqual({ locale: 'zh', page: 'home' });
		expect(parseRoute('/fr')).toEqual({ locale: 'fr', page: 'home' });
		expect(parseRoute('/ja')).toEqual({ locale: 'ja', page: 'home' });
		expect(parseRoute('/essays/before-the-storm')).toEqual({ locale: 'en', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/zh/essays/before-the-storm/')).toEqual({ locale: 'zh', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/fr/essays/before-the-storm')).toEqual({ locale: 'fr', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/ja/essays/before-the-storm')).toEqual({ locale: 'ja', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/charts')).toEqual({ locale: 'en', page: 'charts' });
		expect(parseRoute('/charts/')).toEqual({ locale: 'en', page: 'charts' });
		expect(parseRoute('/zh/charts')).toEqual({ locale: 'zh', page: 'charts' });
		expect(parseRoute('/fr/charts/')).toEqual({ locale: 'fr', page: 'charts' });
		expect(parseRoute('/ja/charts')).toEqual({ locale: 'ja', page: 'charts' });
		expect(parseRoute('/guides')).toEqual({ locale: 'en', page: 'guides' });
		expect(parseRoute('/zh/guides/')).toEqual({ locale: 'zh', page: 'guides' });
		expect(parseRoute('/guides/equity-valuation')).toEqual({ locale: 'en', page: 'guide', slug: 'equity-valuation' });
		expect(parseRoute('/ja/guides/equity-valuation/')).toEqual({ locale: 'ja', page: 'guide', slug: 'equity-valuation' });
		expect(parseRoute('/about')).toEqual({ locale: 'en', page: 'not-found' });
		expect(parseRoute('/ja/about')).toEqual({ locale: 'ja', page: 'not-found' });
	});

	it('keeps old /en URLs readable as an English alias', () => {
		expect(parseRoute('/en')).toEqual({ locale: 'en', page: 'home' });
		expect(parseRoute('/en/essays/before-the-storm')).toEqual({ locale: 'en', page: 'essay', slug: 'before-the-storm' });
		expect(parseRoute('/en/charts')).toEqual({ locale: 'en', page: 'charts' });
		expect(parseRoute('/en/guides/equity-valuation')).toEqual({ locale: 'en', page: 'guide', slug: 'equity-valuation' });
		expect(parseRoute('/en/whatever')).toEqual({ locale: 'en', page: 'not-found' });
	});

	it('builds canonical URLs for a language toggle', () => {
		expect(routePath('en', 'home')).toBe('/');
		expect(routePath('zh', 'home')).toBe('/zh');
		expect(routePath('fr', 'home')).toBe('/fr');
		expect(routePath('ja', 'home')).toBe('/ja');
		expect(routePath('en', 'charts')).toBe('/charts');
		expect(routePath('zh', 'charts')).toBe('/zh/charts');
		expect(routePath('fr', 'charts')).toBe('/fr/charts');
		expect(routePath('ja', 'charts')).toBe('/ja/charts');
		expect(routePath('en', 'guides')).toBe('/guides');
		expect(routePath('zh', 'guides')).toBe('/zh/guides');
		expect(routePath('en', 'guide', 'equity-valuation')).toBe('/guides/equity-valuation');
		expect(routePath('fr', 'guide', 'equity-valuation')).toBe('/fr/guides/equity-valuation');
		expect(routePath('en', 'essay', 'before-the-storm')).toBe('/essays/before-the-storm');
		expect(routePath('zh', 'essay', 'before-the-storm')).toBe('/zh/essays/before-the-storm');
		expect(routePath('fr', 'essay', 'before-the-storm')).toBe('/fr/essays/before-the-storm');
		expect(routePath('ja', 'essay', 'before-the-storm')).toBe('/ja/essays/before-the-storm');
		expect(localizedRoute({ locale: 'en', page: 'essay', slug: 'before-the-storm' }, 'fr')).toBe('/fr/essays/before-the-storm');
		expect(localizedRoute({ locale: 'zh', page: 'essay', slug: 'before-the-storm' }, 'en')).toBe('/essays/before-the-storm');
		expect(localizedRoute({ locale: 'fr', page: 'home' }, 'ja')).toBe('/ja');
		expect(localizedRoute({ locale: 'en', page: 'charts' }, 'fr')).toBe('/fr/charts');
		expect(localizedRoute({ locale: 'ja', page: 'charts' }, 'zh')).toBe('/zh/charts');
		expect(localizedRoute({ locale: 'en', page: 'guides' }, 'ja')).toBe('/ja/guides');
		expect(localizedRoute({ locale: 'en', page: 'guide', slug: 'equity-valuation' }, 'fr')).toBe('/fr/guides/equity-valuation');
	});
});
