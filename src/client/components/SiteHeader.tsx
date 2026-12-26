import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath, sectionHref, type Route } from '../lib/routes';
import BrandMark from './BrandMark';
import LanguageSwitch from './LanguageSwitch';
import ThemeToggle from './ThemeToggle';

export default function SiteHeader({ locale, route }: { locale: Locale; route: Route }) {
	const c = getCopy(locale);
	const home = routePath(locale, 'home');
	return (
		<header className="site-header">
			<div className="container header-inner">
				<a className="brand" href={home} aria-label={c.brand}>
					<BrandMark className="brand-mark" />
					<span className="brand-lockup">
						<span className="brand-name">{c.brand}</span>
						<span className="brand-sub">{c.brandSub}</span>
					</span>
				</a>
				<nav className="site-nav" aria-label={locale === 'zh' ? '主导航' : 'Primary navigation'}>
					<a className={route.page === 'essay' ? 'is-current' : undefined} href={sectionHref(locale, 'letters')}>{c.nav.letters}</a>
					<a href={sectionHref(locale, 'series')}>{c.nav.series}</a>
					<a className={route.page === 'about' ? 'is-current' : undefined} href={routePath(locale, 'about')} aria-current={route.page === 'about' ? 'page' : undefined}>{c.nav.about}</a>
				</nav>
				<div className="header-controls">
					<LanguageSwitch locale={locale} route={route} />
					<ThemeToggle locale={locale} />
				</div>
			</div>
		</header>
	);
}
