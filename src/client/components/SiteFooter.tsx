import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath, sectionHref } from '../lib/routes';
import BrandMark from './BrandMark';

export default function SiteFooter({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	return (
		<footer className="site-footer">
			<div className="container footer-grid">
				<div className="footer-brand">
					<BrandMark className="footer-mark" />
					<p className="footer-name">{c.brand}</p>
					<p className="footer-tagline">{c.footer.tagline}</p>
				</div>
				<nav className="footer-nav" aria-label={locale === 'zh' ? '页脚导航' : 'Footer navigation'}>
					<a href={routePath(locale, 'home')}>{locale === 'zh' ? '首页' : 'Home'}</a>
					<a href={sectionHref(locale, 'letters')}>{c.nav.letters}</a>
					<a href={routePath(locale, 'about')}>{c.nav.about}</a>
				</nav>
				<p className="footer-note">{c.footer.note}</p>
			</div>
			<div className="container footer-bottom">
				<span>© {new Date().getFullYear()} {c.brand}</span>
				<span>{locale === 'zh' ? '写于 2022，保存至今。' : 'Written in 2022. Kept since.'}</span>
			</div>
		</footer>
	);
}
