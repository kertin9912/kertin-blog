import { ArrowUpRight } from 'lucide-react';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

export default function ChartsPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);

	return (
		<main id="main" className="charts-page" aria-labelledby="charts-title">
			<div className="container">
				<header className="charts-header">
					<h1 id="charts-title" className="charts-title">{c.charts.title}</h1>
					<p className="charts-description">{c.charts.description}</p>
				</header>
				<section className="empty-year charts-empty" aria-labelledby="charts-empty-title">
					<h2 id="charts-empty-title" className="empty-title">{c.charts.emptyTitle}</h2>
					<p>{c.charts.emptyBody}</p>
					<a className="pill-link charts-archive-link" href={routePath(locale, 'home')}>
						{c.charts.archiveLink}
						<ArrowUpRight size={16} aria-hidden="true" />
					</a>
				</section>
			</div>
		</main>
	);
}
