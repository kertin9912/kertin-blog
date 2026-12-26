import { ArrowLeft, ArrowRight } from 'lucide-react';
import ArticleMarkdown from '../components/ArticleMarkdown';
import ReadingProgress from '../components/ReadingProgress';
import { essayNeighbours, essays, findEssay, series } from '../content';
import { formatDate, formatNumber, readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath, sectionHref } from '../lib/routes';
import NotFoundPage from './NotFoundPage';

export default function EssayPage({ locale, slug }: { locale: Locale; slug: string }) {
	const essay = findEssay(slug);
	if (!essay) return <NotFoundPage locale={locale} />;
	const c = getCopy(locale);
	const { previous, next, index } = essayNeighbours(essay);
	const counter = formatNumber(index + 1);
	const total = formatNumber(essays.length);
	const letterLabel = locale === 'zh' ? `第 ${counter} 封` : `Letter ${counter}`;

	return (
		<>
			<ReadingProgress />
			<main id="main" className="essay-page">
				<article>
					<header className="container essay-header">
						<div className="essay-topline">
							<a className="text-link small-link" href={sectionHref(locale, 'letters')}><ArrowLeft size={14} aria-hidden="true" />{c.letter.back}</a>
							<span>{series.shortTitle[locale]}</span>
						</div>
						<p className="eyebrow essay-kicker">{letterLabel} <span aria-hidden="true">/</span> {total}</p>
						<h1 className="essay-title">{essay.title[locale]}</h1>
						<p className="essay-summary">{essay.summary[locale]}</p>
						<div className="essay-meta">
							<span>{c.letter.by}</span>
							<span aria-hidden="true">·</span>
							<time dateTime={essay.date}>{formatDate(essay.date, locale)}</time>
							<span aria-hidden="true">·</span>
							<span>{readingLabel(essay.readingMinutes[locale], locale)}</span>
						</div>
					</header>

					<div className="container essay-layout">
						<aside className="essay-rail" aria-label={c.letter.inSeries}>
							<div className="rail-sticky">
								<p className="eyebrow">{c.letter.inSeries}</p>
								<ol className="rail-list">
									{essays.map((item, itemIndex) => (
										<li key={item.slug}>
											<a href={routePath(locale, 'essay', item.slug)} aria-current={item.slug === essay.slug ? 'page' : undefined}>
												<span>{formatNumber(itemIndex + 1)}</span>
												<span>{item.title[locale]}</span>
											</a>
										</li>
									))}
								</ol>
								<div className="rail-themes">
									<p className="eyebrow">{c.letter.themes}</p>
									<p>{essay.tags[locale].join(' / ')}</p>
								</div>
							</div>
						</aside>

						<div className="essay-content">
							<ArticleMarkdown locale={locale}>{essay.content[locale]}</ArticleMarkdown>
							<p className="essay-record">{c.letter.record}</p>

							<nav className="essay-turn" aria-label={locale === 'zh' ? '前后篇' : 'More letters'}>
								{previous ? (
									<a className="turn-card turn-previous" href={routePath(locale, 'essay', previous.slug)}>
										<span className="eyebrow"><ArrowLeft size={14} aria-hidden="true" />{c.letter.previous}</span>
										<strong>{previous.title[locale]}</strong>
									</a>
								) : <span className="turn-placeholder" />}
								{next ? (
									<a className="turn-card turn-next" href={routePath(locale, 'essay', next.slug)}>
										<span className="eyebrow">{c.letter.next}<ArrowRight size={14} aria-hidden="true" /></span>
										<strong>{next.title[locale]}</strong>
									</a>
								) : <span className="turn-placeholder" />}
							</nav>
						</div>
					</div>
				</article>
			</main>
		</>
	);
}
