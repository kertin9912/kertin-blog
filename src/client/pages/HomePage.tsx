import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { essays, series } from '../content';
import { dateParts, formatNumber, readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath, sectionHref } from '../lib/routes';

export default function HomePage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const first = essays[0]!;
	return (
		<main id="main">
			<section className="hero" aria-labelledby="hero-title">
				<div className="container hero-grid">
					<div className="hero-copy">
						<p className="eyebrow hero-eyebrow"><span className="eyebrow-line" aria-hidden="true" />{c.hero.eyebrow}</p>
						<h1 id="hero-title" className="hero-title">{c.hero.titleLead}<br /><em>{c.hero.titleAccent}</em></h1>
						<p className="hero-lede">{c.hero.lede}</p>
						<div className="hero-actions">
							<a className="button button-solid" href={routePath(locale, 'essay', first.slug)}>{c.hero.primary}<ArrowUpRight size={16} aria-hidden="true" /></a>
							<a className="text-link" href="#series">{c.hero.secondary}<span aria-hidden="true">↓</span></a>
						</div>
					</div>
					<aside className="hero-stamp" aria-hidden="true">
						<p className="hero-stamp-kicker">Vol. {series.number}</p>
						<p className="hero-stamp-year">2022</p>
						<div className="hero-stamp-meta">
							<p className="hero-stamp-title">{series.shortTitle[locale]}</p>
							<p className="hero-stamp-period">{series.period[locale]}</p>
						</div>
						<p className="hero-stamp-count">{c.series.count}</p>
					</aside>
				</div>
				<div className="container hero-theme-line">
					<span className="hero-theme-label">{locale === 'zh' ? '观察' : 'Notes on'}</span>
					<div className="hero-themes">
						{c.hero.themes.map((theme) => <span key={theme}>{theme}</span>)}
					</div>
				</div>
			</section>

			<section id="series" className="series-section" aria-labelledby="series-title">
				<div className="container">
					<header className="series-header">
						<p className="series-number" aria-hidden="true">{series.number}</p>
						<div className="series-heading">
							<p className="eyebrow">{c.series.eyebrow}</p>
							<h2 id="series-title" className="section-title">{series.title[locale]}</h2>
						</div>
						<div className="series-summary">
							<p className="series-lede">{series.description[locale]}</p>
							<p className="series-meta"><span>{series.period[locale]}</span><span aria-hidden="true">·</span><span>{c.series.count}</span></p>
						</div>
					</header>

					<div id="letters" className="letters-heading">
						<div>
							<p className="eyebrow">{c.letters.eyebrow}</p>
							<h3>{c.letters.title}</h3>
						</div>
						<p>{c.letters.note}</p>
					</div>

					<ol className="letter-list">
						{essays.map((essay) => {
							const date = dateParts(essay.date, locale);
							return (
								<li key={essay.slug} className="letter-item">
									<a className="letter-row" href={routePath(locale, 'essay', essay.slug)}>
										<span className="letter-index" aria-hidden="true">{formatNumber(essay.order)}</span>
										<time className="letter-date" dateTime={essay.date}>
											<span className="letter-month">{date.month}</span>
											<span className="letter-day">{date.day}</span>
										</time>
										<span className="letter-main">
											<span className="letter-title">{essay.title[locale]}</span>
											<span className="letter-summary">{essay.summary[locale]}</span>
											<span className="letter-tags">{essay.tags[locale].map((tag) => <span key={tag}>{tag}</span>)}</span>
										</span>
										<span className="letter-read">
											<span>{readingLabel(essay.readingMinutes[locale], locale)}</span>
											<span className="letter-read-label">{c.letters.read}<ArrowUpRight size={15} aria-hidden="true" /></span>
										</span>
									</a>
								</li>
							);
						})}
					</ol>

					<p className="series-note">{c.series.lede}</p>
				</div>
			</section>

			<section className="manifesto-wrap" aria-labelledby="method-title">
				<div className="container">
					<div className="manifesto">
						<p className="eyebrow manifesto-eyebrow">{c.method.eyebrow}</p>
						<blockquote className="manifesto-quote">
							<p id="method-title">{c.method.title}</p>
						</blockquote>
						<div className="manifesto-bottom">
							<p>{c.method.body}</p>
							<a className="manifesto-link" href={routePath(locale, 'about')}>{c.method.link}<ArrowRight size={16} aria-hidden="true" /></a>
						</div>
					</div>
				</div>
			</section>
		</main>
	);
}
