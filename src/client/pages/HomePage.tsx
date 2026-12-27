import { ArrowDown, ArrowUp, ArrowUpRight } from 'lucide-react';
import { ESSAY_TOPICS, type EssayTopic } from '../content';
import { archivePosts, archiveYears, tagHref, yearHref, type SortOrder } from '../lib/archive';
import { dateParts, postCountLabel, readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

export default function HomePage({ locale, year, tag = null, sort = 'asc' }: { locale: Locale; year: number | null; tag?: EssayTopic | null; sort?: SortOrder }) {
	const c = getCopy(locale);
	const posts = archivePosts(year, tag, sort);
	const years = archiveYears();
	const heading = year === null ? (tag ? c.archive.tags[tag] : c.archive.allYears) : year;
	const showYear = year === null;
	const sortLabel = sort === 'asc' ? c.archive.oldestFirst : c.archive.newestFirst;
	const nextSort: SortOrder = sort === 'asc' ? 'desc' : 'asc';

	return (
		<main id="main" className="archive-page">
			<div className="container">
				<h1 className="sr-only">{c.archive.title}</h1>

				<div className="archive-controls">
					<div className="archive-filters">
						<div className="filter-row">
							<span className="filter-label">{c.archive.yearLabel}</span>
							<nav className="filter-pills year-switcher" aria-label={c.archive.yearLabel}>
								<a className="year-link" href={yearHref(locale, null, tag, sort)} aria-current={year === null ? 'page' : undefined}>{c.archive.all}</a>
								{years.map((option) => (
									<a
										key={option}
										href={yearHref(locale, option, tag, sort)}
										className="year-link"
										aria-current={option === year ? 'page' : undefined}
									>
										{option}
									</a>
								))}
							</nav>
						</div>
						<div className="filter-row">
							<span className="filter-label">{c.archive.tagLabel}</span>
							<nav className="filter-pills tag-switcher" aria-label={c.archive.tagLabel}>
								<a
									className="tag-link"
									href={yearHref(locale, year, null, sort)}
									aria-current={tag === null ? 'page' : undefined}
								>
									{c.archive.all}
								</a>
								{ESSAY_TOPICS.map((topic) => (
									<a
										key={topic}
										className="tag-link"
										href={topic === tag ? yearHref(locale, year, tag, sort) : tagHref(locale, topic, sort)}
										aria-current={tag === topic ? 'page' : undefined}
									>
										{c.archive.tags[topic]}
									</a>
								))}
							</nav>
						</div>
					</div>
					<a className="sort-toggle" href={yearHref(locale, year, tag, nextSort)} aria-label={`${c.archive.sortLabel}: ${sortLabel}`}>
						{sort === 'asc' ? <ArrowUp size={16} aria-hidden="true" /> : <ArrowDown size={16} aria-hidden="true" />}
						<span>{c.archive.sortLabel}: {sortLabel}</span>
					</a>
				</div>

				<section className="year-section" aria-labelledby="year-heading">
					<div className="year-heading">
						<h2 id="year-heading">{heading}</h2>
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
												{showYear ? <span className="post-year">{essay.date.slice(0, 4)}</span> : null}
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
