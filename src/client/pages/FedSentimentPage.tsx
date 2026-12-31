import { ArrowDown, ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import {
	FED_PARTICIPANTS,
	FED_RANGES,
	computeFedIndex,
	fedIndexChange,
	fedParticipant,
	fedScoreBand,
	filterFedRange,
	type FedParticipantId,
	type FedRange,
} from '../../shared/fedSentiment';
import FedCommitteeRoster from '../components/FedCommitteeRoster';
import FedMethodology from '../components/FedMethodology';
import FedSentimentChart from '../components/FedSentimentChart';
import FedSignalDetail from '../components/FedSignalDetail';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';
import { useFedSentiment } from '../lib/useFedSentiment';

export default function FedSentimentPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale).fedSentiment;
	const { data, loading, failed, retry } = useFedSentiment(locale);
	const [range, setRange] = useState<FedRange>('all');
	const [participantId, setParticipantId] = useState<FedParticipantId | null>(null);
	const [activeId, setActiveId] = useState<string | null>(null);

	const signals = data?.signals ?? [];
	const index = computeFedIndex(signals);
	const latest = signals[signals.length - 1] ?? null;
	const asOf = data?.asOf ?? null;
	const windowSignals = asOf ? filterFedRange(signals, range, asOf) : [];
	const visibleSignals = participantId ? windowSignals.filter((signal) => signal.participantId === participantId) : windowSignals;
	const active = visibleSignals.find((signal) => signal.id === activeId) ?? visibleSignals[visibleSignals.length - 1] ?? null;
	const delta = index ? fedIndexChange(index.series, 30) : null;
	const deltaText = delta === null ? null : c.indexDelta.replace('{change}', `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${Math.abs(delta).toFixed(1)}`);
	const latestParticipant = latest ? fedParticipant(latest.participantId) : null;
	const selectedParticipant = participantId ? fedParticipant(participantId) : null;
	const chooseParticipant = (next: FedParticipantId | null) => {
		setParticipantId(next);
		setActiveId(null);
	};

	return (
		<main id="main" className="fed-page" aria-labelledby="fed-title">
			<div className="container">
				<header className="fed-hero">
					<a className="fed-back-link" href={routePath(locale, 'about')}>
						<ArrowLeft size={15} aria-hidden="true" />
						{c.back}
					</a>
					<p className="fed-eyebrow">{c.eyebrow}</p>
					<h1 id="fed-title">{c.heroTitle}</h1>
					<p className="fed-lede">{c.heroLede}</p>
					{data && asOf ? (
						<div className="fed-hero-meta">
							<span className="fed-chip fed-chip-live"><i aria-hidden="true" />{c.status}</span>
							<span className="fed-chip">{c.metaLatest} · {formatListDate(asOf, locale)}</span>
							<span className="fed-chip">{c.metaBuilt} · {formatListDate(data.generatedAt.slice(0, 10), locale)}</span>
							<span className="fed-chip">{c.metaReviewed.replace('{reviewed}', String(data.reviewed)).replace('{excluded}', String(data.excluded))}</span>
						</div>
					) : null}
				</header>

				{loading ? (
					<div className="fed-state-card" role="status" aria-busy="true">
						<p>{c.loading}</p>
					</div>
				) : failed || !data || !index || !latest || !asOf ? (
					<div className="fed-state-card" role="alert">
						<p>{c.error}</p>
						<button type="button" className="fed-retry" onClick={retry}>{c.retry}</button>
					</div>
				) : (
					<>
						<section className="fed-overview" aria-label={c.indexTitle}>
							<article className="fed-index-card" aria-labelledby="fed-index-title">
								<div className="fed-index-head">
									<h2 id="fed-index-title">{c.indexTitle}</h2>
									<span className={`fed-stance band-${fedScoreBand(index.value)}`}>{c.bands[fedScoreBand(index.value)]}</span>
								</div>
								<div className="fed-index-value">
									<strong>{index.value.toFixed(1)}</strong>
									<span>/100</span>
								</div>
								<p className="fed-index-sub">{c.indexSubtitle}</p>
								<div className="fed-scale" aria-hidden="true">
									<div className="fed-scale-track">
										<span className="fed-scale-zone is-dove" />
										<span className="fed-scale-zone is-neutral" />
										<span className="fed-scale-zone is-hawk" />
										<i style={{ left: `${index.value}%` }} />
									</div>
									<div className="fed-scale-labels">
										<span>{c.scaleDovish}</span>
										<span>{c.scaleNeutral}</span>
										<span>{c.scaleHawkish}</span>
									</div>
								</div>
								<div className="fed-index-foot">
									<span>{c.indexAsOf.replace('{date}', formatListDate(index.asOf, locale))}</span>
									{deltaText ? <span>{deltaText}</span> : null}
								</div>
								<div className="fed-index-stats">
									<div><strong>{data.participantCount}/{FED_PARTICIPANTS.length}</strong><span>{c.stats.participants}</span></div>
									<div><strong>{data.signalCount}</strong><span>{c.stats.readings}</span></div>
									<div><strong>{data.fullTextCount}</strong><span>{c.stats.fullText}</span></div>
								</div>
							</article>

							<article className="fed-latest-card" aria-labelledby="fed-latest-title">
								<div className="fed-latest-head">
									<p className="fed-card-eyebrow">{c.latestEyebrow}</p>
									<span>{formatListDate(latest.date, locale)}</span>
								</div>
								<div className="fed-latest-person">
									<strong>{latestParticipant?.name ?? latest.participantId}</strong>
									<span>{latestParticipant ? `${c.institutions[latestParticipant.institution]} · ${c.roles[latestParticipant.role][latestParticipant.gender]}` : c.venue[latest.venue]}</span>
								</div>
								<h2 id="fed-latest-title">{latest.title}</h2>
								<div className="fed-latest-score-row">
									<span className={`fed-latest-score band-${fedScoreBand(latest.score)}`}>{latest.score}<small>/100</small></span>
									<span className={`fed-stance band-${fedScoreBand(latest.score)}`}>{c.bands[fedScoreBand(latest.score)]}</span>
									<span className="fed-latest-type">{c.venue[latest.venue]} · {latest.outlet}</span>
								</div>
								{latest.quotes[0] ? <blockquote className="fed-latest-quote">“{latest.quotes[0].original}”</blockquote> : null}
								<p className="fed-latest-summary">{latest.analysis.summary}</p>
								<a className="fed-latest-link" href="#fed-read">
									{c.latestCta}
									<ArrowDown size={15} aria-hidden="true" />
								</a>
							</article>
						</section>

						<section className="fed-timeline-section" id="fed-timeline" aria-labelledby="fed-chart-title">
							<div className="fed-section-heading">
								<div>
									<h2 id="fed-chart-title">{c.chartTitle}</h2>
									<p>{c.chartSubtitle}</p>
								</div>
								<div className="fed-timeline-controls">
									<label className="fed-participant-select">
										<span className="sr-only">{c.rosterFilterLabel}</span>
										<select
											value={participantId ?? ''}
											onChange={(event) => chooseParticipant((event.target.value || null) as FedParticipantId | null)}
										>
											<option value="">{c.rosterAll}</option>
											{FED_PARTICIPANTS.map((participant) => (
												<option key={participant.id} value={participant.id}>{participant.name}</option>
											))}
										</select>
									</label>
									<div className="fed-ranges" role="group" aria-label={c.rangeLabel}>
										{FED_RANGES.map((code) => (
											<button key={code} type="button" className="fed-range" aria-pressed={range === code} onClick={() => setRange(code)}>
												{c.ranges[code]}
											</button>
										))}
									</div>
								</div>
							</div>
							{participantId && selectedParticipant ? (
								<div className="fed-filter-line">
									<span>{c.filter.replace('{name}', selectedParticipant.name)}</span>
									<button type="button" onClick={() => chooseParticipant(null)}>{c.clearFilter}</button>
								</div>
							) : null}
							<div className="fed-timeline-grid">
								<div className="fed-chart-card">
									<FedSentimentChart
										locale={locale}
										windowSignals={windowSignals}
										visibleSignals={visibleSignals}
										indexSeries={index.series}
										showIndex={participantId === null}
										activeSignalId={active?.id ?? null}
										asOf={asOf}
										range={range}
										onSelect={setActiveId}
									/>
								</div>
								{active ? <FedSignalDetail locale={locale} signal={active} /> : (
									<aside className="fed-read-card fed-read-empty">
										<p>{c.noReadings}</p>
									</aside>
								)}
							</div>
						</section>

						<FedCommitteeRoster locale={locale} signals={signals} selected={participantId} onSelect={chooseParticipant} />
						<FedMethodology locale={locale} />
					</>
				)}
			</div>
		</main>
	);
}
