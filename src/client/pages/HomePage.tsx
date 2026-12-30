import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, Search, X } from 'lucide-react';
import { ESSAY_TOPICS, essays, type EssayRecord, type EssayTopic } from '../content/catalog';
import VerdictNote from '../components/VerdictNote';
import { ARCHIVE_PAGE_SIZE, archivePosts, archiveYears, nextArchiveCount, tagHref, yearHref, type SortOrder } from '../lib/archive';
import { formatListDate, postCountLabel, readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';
import { buildSearchIndex, filterSearchIndex, loadManagedSearchIndex, loadSearchIndex } from '../lib/search';

export default function HomePage({
	locale,
	year,
	tag = null,
	sort = 'desc',
	allEssays = essays,
	query = '',
	onQueryChange,
	preloadEssay,
}: {
	locale: Locale;
	year: number | null;
	tag?: EssayTopic | null;
	sort?: SortOrder;
	allEssays?: EssayRecord[];
	query?: string;
	onQueryChange?: (query: string) => void;
	preloadEssay?: (slug: string, locale: Locale) => void;
}) {
	const c = getCopy(locale);
	const posts = useMemo(() => archivePosts(year, tag, sort, allEssays), [year, tag, sort, allEssays]);
	const [visibleCount, setVisibleCount] = useState(ARCHIVE_PAGE_SIZE);
	const [searchFocused, setSearchFocused] = useState(false);
	const [contentIndex, setContentIndex] = useState<Record<string, string> | null>(null);
	const loadMoreRef = useRef<HTMLParagraphElement | null>(null);
	const deferredQuery = useDeferredValue(query);
	const wantsSearch = searchFocused || query.trim().length > 0;

	useEffect(() => {
		if (!wantsSearch || contentIndex) return;
		let active = true;
		void Promise.allSettled([loadSearchIndex(locale), loadManagedSearchIndex(locale)])
			.then(([staticIndex, managedIndex]) => {
				if (!active) return;
				// Search still works against metadata and whichever index loaded.
				setContentIndex({
					...(staticIndex.status === 'fulfilled' ? staticIndex.value : {}),
					...(managedIndex.status === 'fulfilled' ? managedIndex.value : {}),
				});
			});
		return () => {
			active = false;
		};
	}, [wantsSearch, locale, contentIndex]);

	const searchIndex = useMemo(
		() => buildSearchIndex(posts, locale, contentIndex ?? undefined),
		[posts, locale, contentIndex],
	);
	const filteredPosts = useMemo(() => filterSearchIndex(searchIndex, deferredQuery), [searchIndex, deferredQuery]);
	const isSearching = query.trim().length > 0;
	const visiblePosts = filteredPosts.slice(0, visibleCount);
	const hasMore = visiblePosts.length < filteredPosts.length;
	const hasFilteredScroll = filteredPosts.length > ARCHIVE_PAGE_SIZE;

	useEffect(() => {
		setVisibleCount(ARCHIVE_PAGE_SIZE);
	}, [locale, year, tag, sort, deferredQuery]);

	useEffect(() => {
		if (!hasMore) return;
		const node = loadMoreRef.current;
		if (!node || typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				setVisibleCount((count) => nextArchiveCount(count, filteredPosts.length));
			}
		}, { rootMargin: '600px 0px' });
		observer.observe(node);
		return () => observer.disconnect();
	}, [hasMore, filteredPosts.length, visibleCount]);

	const years = archiveYears(undefined, allEssays);
	const heading = year === null ? (tag ? c.archive.tags[tag] : c.archive.allYears) : year;
	const sortLabel = sort === 'asc' ? c.archive.oldestFirst : c.archive.newestFirst;
	const nextSort: SortOrder = sort === 'asc' ? 'desc' : 'asc';
	const trimmedQuery = query.trim();
	const withQuery = (href: string) => {
		if (!trimmedQuery) return href;
		return `${href}${href.includes('?') ? '&' : '?'}q=${encodeURIComponent(trimmedQuery)}`;
	};
	const updateQuery = (next: string) => onQueryChange?.(next);

	return (
		<main id="main" className="archive-page">
			<div className="container">
				<h1 className="sr-only">{c.archive.title}</h1>

				<div className="archive-controls">
					<div className="archive-filters">
						<div className="filter-row">
							<span className="filter-label">{c.archive.yearLabel}</span>
							<nav className="filter-pills year-switcher" aria-label={c.archive.yearLabel}>
								<a className="year-link" href={withQuery(yearHref(locale, null, tag, sort))} aria-current={year === null ? 'page' : undefined}>{c.archive.all}</a>
								{years.map((option) => (
									<a
										key={option}
										href={withQuery(yearHref(locale, option, tag, sort))}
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
									href={withQuery(yearHref(locale, year, null, sort))}
									aria-current={tag === null ? 'page' : undefined}
								>
									{c.archive.all}
								</a>
								{ESSAY_TOPICS.map((topic) => (
									<a
										key={topic}
										className="tag-link"
										href={withQuery(topic === tag ? yearHref(locale, year, tag, sort) : tagHref(locale, topic, sort))}
										aria-current={tag === topic ? 'page' : undefined}
									>
										{c.archive.tags[topic]}
									</a>
								))}
							</nav>
						</div>
					</div>
					<a className="sort-toggle" href={withQuery(yearHref(locale, year, tag, nextSort))} aria-label={`${c.archive.sortLabel}: ${sortLabel}`}>
						{sort === 'asc' ? <ArrowUp size={16} aria-hidden="true" /> : <ArrowDown size={16} aria-hidden="true" />}
						<span>{c.archive.sortLabel}: {sortLabel}</span>
					</a>
				</div>

				<section className="year-section" aria-labelledby="year-heading">
					<div className="year-heading">
						<h2 id="year-heading">{heading}</h2>
						<span className="year-count" role="status" aria-live="polite">{postCountLabel(filteredPosts.length, locale)}</span>
						<div className="archive-search" role="search">
							<label className="sr-only" htmlFor="archive-search-input">{c.archive.searchLabel}</label>
							<Search className="archive-search-icon" size={17} aria-hidden="true" />
							<input
								id="archive-search-input"
								className="archive-search-input"
								type="search"
								value={query}
								placeholder={c.archive.searchPlaceholder}
								aria-controls="post-results"
								autoComplete="off"
								spellCheck={false}
								onChange={(event) => updateQuery(event.target.value)}
								onFocus={() => setSearchFocused(true)}
								onBlur={() => setSearchFocused(false)}
							/>
							{query ? (
								<button
									type="button"
									className="archive-search-clear"
									aria-label={c.archive.clearSearch}
									onClick={() => updateQuery('')}
								>
									<X size={15} aria-hidden="true" />
								</button>
							) : null}
						</div>
					</div>

					{filteredPosts.length > 0 ? (
						<ol id="post-results" className="post-list">
							{visiblePosts.map((essay) => {
								return (
									<li key={essay.slug}>
										<a
											className="post-card"
											href={routePath(locale, 'essay', essay.slug)}
											onPointerEnter={() => preloadEssay?.(essay.slug, locale)}
											onFocus={() => preloadEssay?.(essay.slug, locale)}
										>
											<time className="post-date" dateTime={essay.date}>{formatListDate(essay.date, locale)}</time>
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
						<div id="post-results" className="empty-year">
							<p className="empty-title">{isSearching ? c.archive.noSearchResultsTitle : c.archive.emptyTitle}</p>
							<p>{isSearching ? c.archive.noSearchResultsBody : c.archive.emptyBody}</p>
						</div>
					)}
					{hasFilteredScroll ? (
						<p ref={loadMoreRef} className="load-status" role="status" aria-live="polite">
							{(hasMore ? c.archive.showing : c.archive.allShown).replace('{shown}', String(visiblePosts.length)).replace('{total}', String(filteredPosts.length))}
						</p>
					) : null}
				</section>
			</div>
		</main>
	);
}
