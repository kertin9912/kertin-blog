import { ArrowLeft, ArrowRight } from 'lucide-react';
import ArticleGallery from '../components/ArticleGallery';
import ArticleMarkdown from '../components/ArticleMarkdown';
import ReadingProgress from '../components/ReadingProgress';
import VerdictNote from '../components/VerdictNote';
import { essayNeighbours, essays, findEssay, type Essay } from '../content';
import { formatDate, readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';
import NotFoundPage from './NotFoundPage';

export default function EssayPage({ locale, slug, allEssays = essays }: { locale: Locale; slug: string; allEssays?: Essay[] }) {
	const essay = findEssay(slug, allEssays);
	if (!essay) return <NotFoundPage locale={locale} />;
	const c = getCopy(locale);
	const { previous, next } = essayNeighbours(essay, allEssays);

	return (
		<>
			<ReadingProgress />
			<main id="main" className="article-page">
				<div className="container">
					<a className="back-link" href={routePath(locale, 'home')}><ArrowLeft size={16} aria-hidden="true" />{c.article.allPosts}</a>
					<article>
						<header className="article-header">
							<time className="article-date" dateTime={essay.date}>{formatDate(essay.date, locale)}</time>
							<h1 className="article-title">{essay.title[locale]}</h1>
							<p className="article-summary">{essay.summary[locale]}</p>
							<p className="article-meta">{readingLabel(essay.readingMinutes[locale], locale)}</p>
							{essay.verdict ? <VerdictNote locale={locale} verdict={essay.verdict} className="article-verdict" /> : null}
						</header>

						<div className="article-content">
							<ArticleMarkdown locale={locale}>{essay.content[locale]}</ArticleMarkdown>
							<ArticleGallery images={essay.gallery ?? []} locale={locale} title={essay.title[locale]} />
							<p className="article-record">{c.article.record}</p>

							<nav className="post-nav" aria-label={c.article.morePosts}>
								{previous ? (
									<a className="post-nav-link post-nav-previous" href={routePath(locale, 'essay', previous.slug)}>
										<span className="post-nav-label"><ArrowLeft size={14} aria-hidden="true" />{c.article.previous}</span>
										<strong className="post-nav-title">{previous.title[locale]}</strong>
									</a>
								) : <span />}
								{next ? (
									<a className="post-nav-link post-nav-next" href={routePath(locale, 'essay', next.slug)}>
										<span className="post-nav-label">{c.article.next}<ArrowRight size={14} aria-hidden="true" /></span>
										<strong className="post-nav-title">{next.title[locale]}</strong>
									</a>
								) : <span />}
							</nav>
						</div>
					</article>
				</div>
			</main>
		</>
	);
}
