import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight } from 'lucide-react';
import { ESSAY_TOPICS, essays, type Essay, type EssayTopic } from '../content';
import VerdictNote from '../components/VerdictNote';
import { ARCHIVE_PAGE_SIZE, archivePosts, archiveYears, nextArchiveCount, tagHref, yearHref, type SortOrder } from '../lib/archive';
import { dateParts, postCountLabel, readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

export default function HomePage({ locale, year, tag = null, sort = 'asc', allEssays = essays }: { locale: Locale; year: number | null; tag?: EssayTopic | null; sort?: SortOrder; allEssays?: Essay[] }) {
	const c = getCopy(locale);
	const posts = archivePosts(year, tag, sort, allEssays);
	const [visibleCount, setVisibleCount] = useState(ARCHIVE_PAGE_SIZE);
	const loadingRef = useRef(false);
	const visiblePosts = posts.slice(0, visibleCount);
	const hasMore = visiblePosts.length < posts.length;

	useEffect(() => {
		setVisibleCount(ARCHIVE_PAGE_SIZE);
		loadingRef.current = false;
	}, [locale, year, tag, sort]);

	useEffect(() => {
		loadingRef.current = false;
		if (!hasMore) return;
		const onScroll = () => {
			if (loadingRef.current) return;
			const root = document.documentElement;
			if (window.innerHeight + window.scrollY >= root.scrollHeight - 2) {
				loadingRef.current = true;
				setVisibleCount((count) => nextArchiveCount(count, posts.length));
			}
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, [hasMore, posts.length, visibleCount]);

	const years = archiveYears(undefined, allEssays);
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
							{visiblePosts.map((essay) => {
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
												{essay.verdict ? <VerdictNote locale={locale} verdict={essay.verdict} className="post-verdict" /> : null}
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
					{posts.length > ARCHIVE_PAGE_SIZE ? (
						<p className="load-status" role="status" aria-live="polite">
							{(hasMore ? c.archive.showing : c.archive.allShown).replace('{shown}', String(visiblePosts.length)).replace('{total}', String(posts.length))}
						</p>
					) : null}
				</section>
			</div>
		</main>
	);
}
