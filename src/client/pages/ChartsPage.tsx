import { ArrowUpRight } from 'lucide-react';
import { latestCharts } from '../content/charts';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

function chartVariant(image: string, width: 1200 | 2400, extension: string) {
	return `${image.replace(/\.png$/, '')}-${width}.${extension} ${width}w`;
}

export default function ChartsPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);

	return (
		<main id="main" className="charts-page" aria-labelledby="charts-title">
			<div className="container">
				<header className="charts-header">
					<h1 id="charts-title" className="charts-title">{c.charts.title}</h1>
					<p className="charts-description">{c.charts.description}</p>
				</header>
				{latestCharts.length > 0 ? (
					<ol className="chart-list">
						{latestCharts.map((chart, index) => {
							const title = chart.title[locale];
							return (
								<li key={chart.id}>
									<figure className="chart-entry">
										<a
											className="chart-frame"
											href={chart.image}
											target="_blank"
											rel="noopener noreferrer"
											aria-label={`${c.charts.openFullSize}: ${title}`}
										>
											<picture>
												<source
													type="image/avif"
													srcSet={`${chartVariant(chart.image, 1200, 'avif')}, ${chartVariant(chart.image, 2400, 'avif')}`}
													sizes="(max-width: 1012px) calc(100vw - 32px), 980px"
												/>
												<source
													type="image/webp"
													srcSet={`${chartVariant(chart.image, 1200, 'webp')}, ${chartVariant(chart.image, 2400, 'webp')}`}
													sizes="(max-width: 1012px) calc(100vw - 32px), 980px"
												/>
												<img
													src={chart.image}
													srcSet={`${chartVariant(chart.image, 1200, 'png')}, ${chart.image} 2400w`}
													sizes="(max-width: 1012px) calc(100vw - 32px), 980px"
													alt={chart.alt[locale]}
													width={chart.width}
													height={chart.height}
													loading={index === 0 ? 'eager' : 'lazy'}
													decoding="async"
													fetchPriority={index === 0 ? 'high' : undefined}
												/>
											</picture>
										</a>
										<figcaption className="chart-copy">
											<div className="chart-eyebrow">
												<span className="chart-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
												<time dateTime={chart.date}>{formatListDate(chart.date, locale)}</time>
											</div>
											<h2 className="chart-title">{title}</h2>
											<p className="chart-description">{chart.description[locale]}</p>
											<a className="chart-open-link" href={chart.image} target="_blank" rel="noopener noreferrer">
												{c.charts.openFullSize}
												<ArrowUpRight size={15} aria-hidden="true" />
											</a>
										</figcaption>
									</figure>
								</li>
							);
						})}
					</ol>
				) : (
					<section className="empty-year charts-empty" aria-labelledby="charts-empty-title">
						<h2 id="charts-empty-title" className="empty-title">{c.charts.emptyTitle}</h2>
						<p>{c.charts.emptyBody}</p>
						<a className="pill-link charts-archive-link" href={routePath(locale, 'home')}>
							{c.charts.archiveLink}
							<ArrowUpRight size={16} aria-hidden="true" />
						</a>
					</section>
				)}
			</div>
		</main>
	);
}
