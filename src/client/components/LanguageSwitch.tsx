import { Fragment } from 'react';
import { HTML_LANG, LOCALES, type Locale } from '../lib/locale';
import { getCopy } from '../lib/i18n';
import { localizedRoute, type Route } from '../lib/routes';

export default function LanguageSwitch({ locale, route, search = '' }: { locale: Locale; route: Route; search?: string }) {
	const c = getCopy(locale);
	return (
		<div className="language-switch" role="group" aria-label={c.language.label}>
			{LOCALES.map((code, index) => (
				<Fragment key={code}>
					{index > 0 ? <span aria-hidden="true">/</span> : null}
					<a
						href={`${localizedRoute(route, code)}${route.page === 'home' ? search : ''}`}
						lang={HTML_LANG[code]}
						aria-current={locale === code ? 'true' : undefined}
					>
						{c.language[code]}
					</a>
				</Fragment>
			))}
		</div>
	);
}
