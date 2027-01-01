import type { ReactNode } from 'react';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

export type MarketsSection = 'markets' | 'markets-macro' | 'markets-major-companies';

export default function MarketsLayout({
	locale,
	page,
	children,
}: {
	locale: Locale;
	page: MarketsSection;
	children: ReactNode;
}) {
	const c = getCopy(locale).markets;
	const titles: Record<MarketsSection, string> = {
		markets: c.title,
		'markets-macro': c.macro.title,
		'markets-major-companies': c.majorCompanies.title,
	};
	const tabs: Array<{ page: MarketsSection; label: string }> = [
		{ page: 'markets', label: c.tabs.overview },
		{ page: 'markets-macro', label: c.tabs.macro },
		{ page: 'markets-major-companies', label: c.tabs.majorCompanies },
	];

	return (
		<main id="main" className="markets-page" aria-labelledby="markets-title">
			<div className="container">
				<h1 id="markets-title" className="sr-only">{titles[page]}</h1>
				<nav className="markets-nav" aria-label={c.navLabel}>
					{tabs.map((tab) => (
						<a
							key={tab.page}
							className="markets-nav-link"
							href={routePath(locale, tab.page)}
							aria-current={tab.page === page ? 'page' : undefined}
						>
							{tab.label}
						</a>
					))}
				</nav>
				{children}
			</div>
		</main>
	);
}
