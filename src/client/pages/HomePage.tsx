import { ArrowUpRight } from 'lucide-react';
import { essays } from '../content';
import { archiveYears, essaysInYear, yearHref } from '../lib/archive';
import { dateParts, postCountLabel, readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

export default function HomePage({ locale, year }: { locale: Locale; year: number }) {
	const c = getCopy(locale);
	const posts = essaysInYear(year);
	const years = archiveYears();
	return (
		<main id="main" className="archive-page">
			<div className="container">
				<header className="archive-header">
					<h1>{c.archive.title}</h1>
					<p>{postCountLabel(essays.length, locale)}</p>
				</header>

				<nav className="year-switcher" aria-label={c.archive.yearLabel}>
					{years.map((option) => (
						<a
							key={option}
							href={yearHref(locale, option)}
							className="year-link"
							aria-current={option === year ? 'page' : undefined}
						>
							{option}
						</a>
					))}
				</nav>

				<section className="year-section" aria-labelledby="year-heading">
					<div className="year-heading">
						<h2 id="year-heading">{year}</h2>
						<span>{postCountLabel(posts.length, locale)}</span>
					</div>

					{posts.length > 0 ? (
						<ol className="post-list">
							{posts.map((essay) => {
								const date = dateParts(essay.date, locale);
								return (
									<li key={essay.slug}>
										<a className="post-card" href={routePath(locale, 'essay', essay.slug)}>
											<time className="post-date" dateTime={essay.date}>
												<span className="post-month">{date.month}</span>
												<span className="post-day">{date.day}</span>
											</time>
											<div className="post-copy">
												<h3 className="post-title">{essay.title[locale]}</h3>
												<p className="post-summary">{essay.summary[locale]}</p>
												<p className="post-meta">{readingLabel(essay.readingMinutes[locale], locale)}</p>
											</div>
											<span className="post-arrow" aria-hidden="true"><ArrowUpRight size={20} /></span>
										</a>
									</li>
								);
							})}
						</ol>
					) : (
						<div className="empty-year">
							<p className="empty-title">{c.archive.emptyTitle}</p>
							<p>{c.archive.emptyBody}</p>
						</div>
					)}
				</section>
			</div>
		</main>
	);
}
