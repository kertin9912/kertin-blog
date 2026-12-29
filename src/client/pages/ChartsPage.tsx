import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import FinanceMediaGallery from '../components/FinanceMediaGallery';
import { latestCharts } from '../content/charts';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

const CHART_SIZES = '(max-width: 588px) calc(100vw - 88px), 500px';

function chartVariant(image: string, width: 1200 | 2400, extension: string) {
	return `${image.replace(/\.png$/, '')}-${width}.${extension} ${width}w`;
}

export default function ChartsPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const total = latestCharts.length;
	const [activeIndex, setActiveIndex] = useState(0);
	const railRef = useRef<HTMLOListElement | null>(null);
	const slideRefs = useRef<Array<HTMLLIElement | null>>([]);
	const frameRef = useRef<number | null>(null);

	useEffect(() => {
		const rail = railRef.current;
		if (!rail || total === 0) return;
		const update = () => {
			frameRef.current = null;
			const center = rail.scrollLeft + rail.clientWidth / 2;
			let nearest = 0;
			let nearestDistance = Number.POSITIVE_INFINITY;
			for (let index = 0; index < total; index += 1) {
				const slide = slideRefs.current[index];
				if (!slide) continue;
				const distance = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
				if (distance < nearestDistance) {
					nearest = index;
					nearestDistance = distance;
				}
			}
			setActiveIndex((current) => (current === nearest ? current : nearest));
		};
		const onScroll = () => {
			if (frameRef.current !== null) return;
			frameRef.current = requestAnimationFrame(update);
		};
		rail.addEventListener('scroll', onScroll, { passive: true });
		const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onScroll);
		observer?.observe(rail);
		update();
		return () => {
			rail.removeEventListener('scroll', onScroll);
			observer?.disconnect();
			if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
		};
	}, [total]);

	const goToChart = (index: number) => {
		const rail = railRef.current;
		const slide = slideRefs.current[index];
		if (!rail || !slide) return;
		const reduceMotion = typeof window.matchMedia === 'function'
			&& window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		rail.scrollTo({
			left: slide.offsetLeft - (rail.clientWidth - slide.offsetWidth) / 2,
			behavior: reduceMotion ? 'auto' : 'smooth',
		});
	};

	useEffect(() => {
		if (total <= 1) return;
		const onPageKeyDown = (event: KeyboardEvent) => {
			if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
			const target = event.target;
			if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
			if (target instanceof Element && target.closest('.finance-media-section')) return;
			if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
			event.preventDefault();
			const next = event.key === 'ArrowLeft' ? Math.max(0, activeIndex - 1) : Math.min(total - 1, activeIndex + 1);
			if (next !== activeIndex) goToChart(next);
		};
		window.addEventListener('keydown', onPageKeyDown);
		return () => window.removeEventListener('keydown', onPageKeyDown);
	}, [activeIndex, total]);

	return (
		<main id="main" className="charts-page" aria-labelledby="charts-title">
			<div className="container">
				<h1 id="charts-title" className="sr-only">{c.charts.title}</h1>
				<section className="charts-own-section" aria-labelledby="own-charts-title">
					<div className="charts-section-heading">
						<h2 id="own-charts-title">{c.charts.ownTitle}</h2>
						<p>{c.charts.ownIntro}</p>
					</div>
					{total > 0 ? (
					<div className="chart-carousel" role="region" aria-roledescription="carousel" aria-label={c.charts.ownTitle}>
						<ol
							id="chart-rail"
							ref={railRef}
							className="chart-list"
						>
							{latestCharts.map((chart, index) => {
								const title = chart.title[locale];
								return (
									<li
										key={chart.id}
										ref={(node) => { slideRefs.current[index] = node; }}
										className="chart-slide"
										data-active={index === activeIndex}
										data-position={index < activeIndex ? 'before' : index > activeIndex ? 'after' : 'active'}
										aria-setsize={total}
										aria-posinset={index + 1}
									>
										<figure className="chart-entry">
											<a
												className="chart-frame"
												href={chart.image}
												target="_blank"
												rel="noopener noreferrer"
												aria-label={`${c.charts.openFullSize}: ${title}`}
												onClick={(event) => {
													if (index === activeIndex) return;
													event.preventDefault();
													goToChart(index);
												}}
											>
												<picture>
													<source
														type="image/avif"
														srcSet={`${chartVariant(chart.image, 1200, 'avif')}, ${chartVariant(chart.image, 2400, 'avif')}`}
														sizes={CHART_SIZES}
													/>
													<source
														type="image/webp"
														srcSet={`${chartVariant(chart.image, 1200, 'webp')}, ${chartVariant(chart.image, 2400, 'webp')}`}
														sizes={CHART_SIZES}
													/>
													<img
														src={chart.image}
														srcSet={`${chartVariant(chart.image, 1200, 'png')}, ${chart.image} 2400w`}
														sizes={CHART_SIZES}
														alt={chart.alt[locale]}
														width={chart.width}
														height={chart.height}
													loading={index === 0 ? 'eager' : 'lazy'}
													decoding="async"
													{...(index === 0 ? { fetchpriority: 'high' } : {})}
													/>
												</picture>
											</a>
											<figcaption className="chart-copy">
												<div className="chart-eyebrow">
													<span className="chart-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
													<time dateTime={chart.date}>{formatListDate(chart.date, locale)}</time>
												</div>
												<h3 className="chart-title">{title}</h3>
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
						<div className="chart-navigation">
							<div className="chart-dots">
								{latestCharts.map((chart, index) => (
									<button
										key={chart.id}
										type="button"
										className="chart-dot"
										aria-label={c.charts.showChart.replace('{n}', String(index + 1)).replace('{title}', chart.title[locale])}
										aria-current={index === activeIndex ? 'true' : undefined}
										aria-controls="chart-rail"
										onClick={() => goToChart(index)}
									>
										<span aria-hidden="true" />
									</button>
								))}
							</div>
							<div className="chart-controls">
								<span className="chart-counter" aria-live="polite" aria-atomic="true">
									{String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
								</span>
								<button
									type="button"
									className="chart-step"
									aria-label={c.charts.previousChart}
									aria-controls="chart-rail"
									disabled={activeIndex === 0}
									onClick={() => goToChart(activeIndex - 1)}
								>
									<ArrowLeft size={18} aria-hidden="true" />
								</button>
								<button
									type="button"
									className="chart-step"
									aria-label={c.charts.nextChart}
									aria-controls="chart-rail"
									disabled={activeIndex === total - 1}
									onClick={() => goToChart(activeIndex + 1)}
								>
									<ArrowRight size={18} aria-hidden="true" />
								</button>
							</div>
						</div>
					</div>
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
				</section>
				<FinanceMediaGallery locale={locale} />
			</div>
		</main>
	);
}
