import { ArrowUpRight } from 'lucide-react';
import { guides } from '../content/guides';
import { readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

export default function GuidesPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);

	return (
		<main id="main" className="guides-page" aria-labelledby="guides-title">
			<div className="container">
				<header className="guides-header">
					<h1 id="guides-title" className="guides-title">{c.guides.title}</h1>
					<p className="guides-description">{c.guides.description}</p>
				</header>
				{guides.length > 0 ? (
					<ol className="guide-list">
						{guides.map((guide) => (
							<li key={guide.slug}>
								<a className="guide-card" href={routePath(locale, 'guide', guide.slug)}>
									<div className="guide-card-copy">
										<span className="guide-eyebrow">{c.guides.eyebrow}</span>
										<h2 className="guide-title">{guide.title[locale]}</h2>
										<p className="guide-summary">{guide.summary[locale]}</p>
										<p className="guide-meta">{readingLabel(guide.readingMinutes[locale], locale)}</p>
									</div>
									<span className="post-arrow" aria-hidden="true"><ArrowUpRight size={20} /></span>
								</a>
							</li>
						))}
					</ol>
				) : (
					<div className="empty-year">
						<p className="empty-title">{c.guides.title}</p>
					</div>
				)}
			</div>
		</main>
	);
}
