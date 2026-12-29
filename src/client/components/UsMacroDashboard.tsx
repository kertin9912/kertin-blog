import { ArrowUpRight } from 'lucide-react';
import {
	US_MACRO_GROUPS,
	US_MACRO_SOURCE_URL,
	US_MACRO_SUMMARY_IDS,
	usMacroDescriptor,
	usMacroSeriesUrl,
} from '../../shared/usMacro';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import {
	formatUsMacroDelta,
	formatUsMacroMonthYear,
	formatUsMacroObservationDate,
	formatUsMacroValue,
} from '../lib/usMacro';
import { useUsMacroDashboard } from '../lib/useUsMacroDashboard';
import UsMacroMiniChart from './UsMacroMiniChart';

export default function UsMacroDashboard({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const copy = c.macro.dashboard;
	const { data, loading, failed, retry } = useUsMacroDashboard();
	const metrics = data?.metrics ?? [];

	return (
		<section className="macro-card us-macro-dashboard" aria-labelledby="us-macro-title" aria-busy={loading && !data}>
			<header className="macro-card-header">
				<p className="macro-eyebrow">{copy.eyebrow}</p>
				<h2 id="us-macro-title" className="macro-title">{copy.title}</h2>
				<p className="macro-intro">{copy.intro}</p>
			</header>
			<div className="macro-card-body us-macro-body">
				{data ? (
					<>
						{data.stale ? <p className="macro-stale" role="status">{copy.stale}</p> : null}
						<section className="us-macro-readthrough" aria-labelledby="us-macro-readthrough-title">
							<div className="us-macro-subheading">
								<h3 id="us-macro-readthrough-title">{copy.readthroughTitle}</h3>
								<p>{copy.readthroughIntro}</p>
							</div>
							<ol className="us-macro-headline-grid" aria-label={copy.readthroughLabel}>
								{US_MACRO_SUMMARY_IDS.map((id, index) => {
									const metric = metrics.find((candidate) => candidate.id === id);
									if (!metric) return null;
									const info = copy.headline[id];
									const delta = metric.previous ? metric.latest.value - metric.previous.value : null;
									const details = [
										copy.latest.replace('{date}', formatUsMacroObservationDate(id, metric.latest.date, locale)),
										delta === null ? '' : `${formatUsMacroDelta(id, delta, locale)} ${copy.vsPrior}`,
									].filter(Boolean).join(' · ');
									return (
										<li className="us-macro-headline" key={id}>
											<div className="us-macro-headline-top">
												<span className="us-macro-step">{String(index + 1).padStart(2, '0')}</span>
												<span className="us-macro-headline-category">{info.label}</span>
											</div>
											<strong className="us-macro-headline-value">{formatUsMacroValue(id, metric.latest.value, locale)}</strong>
											<span className="us-macro-headline-detail">{info.detail}</span>
											<span className="us-macro-headline-meta">{details}</span>
										</li>
									);
								})}
							</ol>
						</section>
						<div className="us-macro-groups">
							{US_MACRO_GROUPS.map((group, groupIndex) => {
								const groupCopy = copy.groups[group];
								return (
									<section className="us-macro-group" key={group} aria-labelledby={`us-macro-group-${group}`}>
										<header className="us-macro-group-header">
											<div className="us-macro-group-title">
												<span className="us-macro-group-index">{String(groupIndex + 1).padStart(2, '0')}</span>
												<h3 id={`us-macro-group-${group}`}>{groupCopy.title}</h3>
											</div>
											<p>{groupCopy.description}</p>
										</header>
										<div className="us-macro-grid">
											{metrics.filter((metric) => usMacroDescriptor(metric.id).group === group).map((metric) => {
												const descriptor = usMacroDescriptor(metric.id);
												const info = copy.metrics[metric.id];
												const delta = metric.previous ? metric.latest.value - metric.previous.value : null;
												return (
													<article className="us-macro-metric" key={metric.id}>
														<div className="us-macro-metric-head">
															<h4>
																<a
																	href={usMacroSeriesUrl(descriptor)}
																	target="_blank"
																	rel="noreferrer"
																	aria-label={copy.seriesLinkLabel.replace('{metric}', info.label)}
																>
																	{info.label}
																	<ArrowUpRight size={11} aria-hidden="true" />
																</a>
															</h4>
															<time dateTime={metric.latest.date}>{formatUsMacroObservationDate(metric.id, metric.latest.date, locale)}</time>
														</div>
														<div className="us-macro-metric-value-row">
															<strong className="us-macro-metric-value">{formatUsMacroValue(metric.id, metric.latest.value, locale)}</strong>
															{delta === null ? null : (
																<span className="us-macro-metric-delta">
																	{formatUsMacroDelta(metric.id, delta, locale)}
																	{' '}
																	<span className="us-macro-metric-delta-label">{copy.vsPrior}</span>
																</span>
															)}
														</div>
														<p className="us-macro-metric-detail">{info.detail}</p>
														<UsMacroMiniChart
															points={metric.history}
															kind={descriptor.chart}
															label={copy.chartLabel.replace('{metric}', info.label)}
														/>
														<div className="us-macro-metric-range">
															<span>{formatUsMacroMonthYear(metric.history[0]!.date, locale)}</span>
															<span>{formatUsMacroMonthYear(metric.latest.date, locale)}</span>
														</div>
													</article>
												);
											})}
										</div>
									</section>
								);
							})}
						</div>
						<p className="us-macro-note">{copy.note}</p>
						<details className="us-macro-method">
							<summary>{copy.methodLabel}</summary>
							<p>{copy.methodIntro}</p>
							<ul>
								{copy.methodItems.map((item) => <li key={item}>{item}</li>)}
							</ul>
						</details>
					</>
				) : failed ? (
					<div className="macro-card-status" role="alert">
						<span>{copy.error}</span>
						<button type="button" className="macro-retry" onClick={retry}>{c.macro.retry}</button>
					</div>
				) : (
					<p className="macro-card-status" role="status">{copy.loading}</p>
				)}
			</div>
			<footer className="macro-card-footer">
				<span>{data ? copy.sourceDate.replace('{date}', formatListDate(data.latestObservation, locale)) : ''}</span>
				<a className="macro-source" href={US_MACRO_SOURCE_URL} target="_blank" rel="noreferrer">
					{copy.sourceLink}
					<ArrowUpRight size={13} aria-hidden="true" />
				</a>
			</footer>
		</section>
	);
}
