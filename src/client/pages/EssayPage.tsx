import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import ArticleGallery from '../components/ArticleGallery';
import ArticleMarkdown from '../components/ArticleMarkdown';
import ReadingProgress from '../components/ReadingProgress';
import VerdictNote from '../components/VerdictNote';
import { loadEssayBody } from '../content/bodies';
import { essayNeighbours, essays, findEssay, type EssayRecord } from '../content/catalog';
import { formatDate, readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';
import NotFoundPage from './NotFoundPage';

const MathMarkdown = lazy(() => import('../components/MathMarkdown'));

function useEssayBody(essay: EssayRecord, locale: Locale) {
	const supplied = essay.content?.[locale];
	const key = `${essay.slug}:${locale}`;
	const [loaded, setLoaded] = useState<{ key: string; content: string | null; failed: boolean }>({
		key,
		content: null,
		failed: false,
	});

	useEffect(() => {
		if (supplied !== undefined) return;
		let active = true;
		setLoaded({ key, content: null, failed: false });
		loadEssayBody(essay.slug, locale)
			.then((content) => {
				if (active) setLoaded({ key, content, failed: false });
			})
			.catch(() => {
				if (active) setLoaded({ key, content: null, failed: true });
			});
		return () => {
			active = false;
		};
	}, [essay.slug, key, locale, supplied]);

	return {
		content: supplied ?? (loaded.key === key ? loaded.content : null),
		failed: supplied === undefined && loaded.key === key && loaded.failed,
	};
}

export function preloadEssay(slug: string, locale: Locale) {
	void loadEssayBody(slug, locale).catch(() => undefined);
}

export default function EssayPage({ locale, slug, allEssays = essays }: { locale: Locale; slug: string; allEssays?: EssayRecord[] }) {
	const essay = findEssay(slug, allEssays);
	if (!essay) return <NotFoundPage locale={locale} />;
	return <EssayArticle key={`${essay.slug}:${locale}`} essay={essay} locale={locale} allEssays={allEssays} />;
}

function EssayArticle({ essay, locale, allEssays }: { essay: EssayRecord; locale: Locale; allEssays: EssayRecord[] }) {
	const c = getCopy(locale);
	const { previous, next } = essayNeighbours(essay, allEssays);
	const body = useEssayBody(essay, locale);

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
							{body.content ? (
								body.content.includes('$$') ? (
									<Suspense fallback={<p className="article-loading" role="status">{c.article.loading}</p>}>
										<MathMarkdown locale={locale}>{body.content}</MathMarkdown>
									</Suspense>
								) : (
									<ArticleMarkdown locale={locale}>{body.content}</ArticleMarkdown>
								)
							) : (
								<p className="article-loading" role={body.failed ? 'alert' : 'status'}>
									{body.failed ? c.article.loadFailed : c.article.loading}
								</p>
							)}
							<ArticleGallery images={essay.gallery ?? []} locale={locale} title={essay.title[locale]} />
							<p className="article-record">{c.article.record}</p>

							<nav className="post-nav" aria-label={c.article.morePosts}>
								{previous ? (
									<a
										className="post-nav-link post-nav-previous"
										href={routePath(locale, 'essay', previous.slug)}
										onPointerEnter={() => preloadEssay(previous.slug, locale)}
										onFocus={() => preloadEssay(previous.slug, locale)}
									>
										<span className="post-nav-label"><ArrowLeft size={14} aria-hidden="true" />{c.article.previous}</span>
										<strong className="post-nav-title">{previous.title[locale]}</strong>
									</a>
								) : <span />}
								{next ? (
									<a
										className="post-nav-link post-nav-next"
										href={routePath(locale, 'essay', next.slug)}
										onPointerEnter={() => preloadEssay(next.slug, locale)}
										onFocus={() => preloadEssay(next.slug, locale)}
									>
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
