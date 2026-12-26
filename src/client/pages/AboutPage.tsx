import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { essays, series } from '../content';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath, sectionHref } from '../lib/routes';

export default function AboutPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const first = essays[0]!;
	return (
		<main id="main" className="about-page">
			<section className="container about-hero">
				<p className="eyebrow">{c.about.eyebrow}</p>
				<h1>{c.about.title}</h1>
			</section>
			<div className="container about-grid">
				<div className="about-copy">
					{c.about.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
				</div>
				<aside className="about-aside">
					<p className="eyebrow">{c.series.eyebrow}</p>
					<p className="about-series-title">{series.title[locale]}</p>
					<p className="about-series-description">{series.description[locale]}</p>
					<p className="about-series-meta">{series.period[locale]}<br />{c.series.count}</p>
					<a className="text-link" href={routePath(locale, 'essay', first.slug)}>{c.hero.primary}<ArrowUpRight size={15} aria-hidden="true" /></a>
				</aside>
			</div>

			<section className="container principles-section" aria-labelledby="principles-heading">
				<p id="principles-heading" className="eyebrow">{c.about.principlesEyebrow}</p>
				<ol className="principles-list">
					{c.about.principles.map((principle) => (
						<li key={principle.number}>
							<span className="principle-number" aria-hidden="true">{principle.number}</span>
							<h2>{principle.title}</h2>
							<p>{principle.body}</p>
						</li>
					))}
				</ol>
			</section>

			<section className="container about-disclosure">
				<p className="eyebrow">{c.about.disclosureTitle}</p>
				<p>{c.about.disclosure}</p>
			</section>

			<div className="container about-back">
				<a className="text-link small-link" href={sectionHref(locale, 'letters')}><ArrowLeft size={14} aria-hidden="true" />{c.about.back}</a>
			</div>
		</main>
	);
}
