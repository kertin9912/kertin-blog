import { localizedRoute, type Route } from '../lib/routes';
import { rememberLocale, type Locale } from '../lib/locale';
import { getCopy } from '../lib/i18n';

export default function LanguageSwitch({ locale, route }: { locale: Locale; route: Route }) {
	const c = getCopy(locale);
	return (
		<div className="language-switch" role="group" aria-label={c.language.label}>
			<a href={localizedRoute(route, 'zh')} lang="zh-CN" aria-current={locale === 'zh' ? 'true' : undefined} onClick={() => rememberLocale('zh')}>{c.language.zh}</a>
			<span aria-hidden="true">/</span>
			<a href={localizedRoute(route, 'en')} lang="en" aria-current={locale === 'en' ? 'true' : undefined} onClick={() => rememberLocale('en')}>{c.language.en}</a>
		</div>
	);
}
