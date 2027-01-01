import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { isMarketsPage, routePath, type Route } from '../lib/routes';
import LanguageSwitch from './LanguageSwitch';
import ThemeToggle from './ThemeToggle';

export default function SiteHeader({ locale, route, search = '' }: { locale: Locale; route: Route; search?: string }) {
	const c = getCopy(locale);
	const home = routePath(locale, 'home');
	const brandHref = route.page === 'home' ? `${home}${search}` : home;
	const blogActive = route.page === 'home' || route.page === 'essay';
	return (
		<header className="site-header">
			<div className="container site-header-inner">
				<div className="site-brand-group">
					<a className="site-brand" href={brandHref}>
						<img className="site-logo" src="/icon.png" alt="" width={28} height={28} />
						<span>{c.brand}</span>
					</a>
					<nav className="site-nav" aria-label={c.navigation.label}>
						<a
							className="site-nav-link"
							href={brandHref}
							aria-current={blogActive ? 'page' : undefined}
						>
							{c.navigation.blog}
						</a>
						<a
							className="site-nav-link"
							href={routePath(locale, 'markets')}
							aria-current={isMarketsPage(route.page) ? 'page' : undefined}
						>
							{c.navigation.markets}
						</a>
						<a
							className="site-nav-link"
							href={routePath(locale, 'charts')}
							aria-current={route.page === 'charts' ? 'page' : undefined}
						>
							{c.navigation.charts}
						</a>
						<a
							className="site-nav-link"
							href={routePath(locale, 'about')}
							aria-current={route.page === 'about' ? 'page' : undefined}
						>
							{c.navigation.about}
						</a>
					</nav>
				</div>
				<div className="header-actions">
					<LanguageSwitch locale={locale} route={route} search={route.page === 'home' ? search : ''} />
					<ThemeToggle locale={locale} />
				</div>
			</div>
		</header>
	);
}
