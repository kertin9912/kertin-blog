import { localizedRoute, type Route } from '../lib/routes';
import type { Locale } from '../lib/locale';
import { getCopy } from '../lib/i18n';

export default function LanguageSwitch({ locale, route, search = '' }: { locale: Locale; route: Route; search?: string }) {
	const c = getCopy(locale);
	return (
		<div className="language-switch" role="group" aria-label={c.language.label}>
			<a href={`${localizedRoute(route, 'zh')}${route.page === 'home' ? search : ''}`} lang="zh-CN" aria-current={locale === 'zh' ? 'true' : undefined}>{c.language.zh}</a>
			<span aria-hidden="true">/</span>
			<a href={`${localizedRoute(route, 'en')}${route.page === 'home' ? search : ''}`} lang="en" aria-current={locale === 'en' ? 'true' : undefined}>{c.language.en}</a>
		</div>
	);
}
