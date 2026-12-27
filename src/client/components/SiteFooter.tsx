import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

export default function SiteFooter({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	return (
		<footer className="site-footer">
			<div className="container site-footer-inner">
				<span>© {new Date().getFullYear()} {c.brand.replace(/^k/, 'K')}</span>
				<span className="site-footer-disclosure">{c.disclosure}</span>
			</div>
		</footer>
	);
}
