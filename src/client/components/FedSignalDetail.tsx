import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { FED_COMPONENTS, fedParticipant, fedParticipantRoleAt, fedScoreBand, type FedSignalView } from '../../shared/fedSentiment';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

function QuoteBlock({ original, translation, translationLabel }: { original: string; translation: string | null; translationLabel: string }) {
	return (
		<div className="fed-quote-block">
			<blockquote className="fed-quote">“{original}”</blockquote>
			{translation ? (
				<p className="fed-quote-translation">
					<span>{translationLabel}</span>
					{translation}
				</p>
			) : null}
		</div>
	);
}

export default function FedSignalDetail({ locale, signal }: { locale: Locale; signal: FedSignalView }) {
	const c = getCopy(locale).fedSentiment;
	const participant = fedParticipant(signal.participantId);
	const role = participant ? (fedParticipantRoleAt(participant.id, signal.date) ?? participant.role) : null;
	const band = fedScoreBand(signal.score);
	const primary = signal.quotes[0];
	const more = signal.quotes.slice(1);
	const cardRef = useRef<HTMLElement>(null);

	useEffect(() => {
		if (cardRef.current) cardRef.current.scrollTop = 0;
	}, [signal.id]);

	return (
		<aside ref={cardRef} className="fed-read-card" id="fed-read" aria-labelledby="fed-read-title">
			<div className="fed-read-head">
				<div>
					<p className="fed-read-eyebrow">{c.detailEyebrow}</p>
					<p className="fed-read-meta">{formatListDate(signal.date, locale)} · {c.venue[signal.venue]}</p>
				</div>
				<div className={`fed-read-score band-${band}`} aria-label={`${signal.score} / 100`}>
					<strong>{signal.score}</strong>
					<span>/100</span>
				</div>
			</div>
			<div className="fed-read-title-row">
				<h3 id="fed-read-title">{signal.title}</h3>
				<span className={`fed-stance band-${band}`}>{c.bands[band]}</span>
			</div>
			{locale !== 'en' ? <p className="fed-read-original"><span>{c.originalTitle}</span>{signal.originalTitle}</p> : null}
			<div className="fed-read-person">
				<strong>{participant?.name ?? signal.participantId}</strong>
				<span>
					{participant && role ? `${c.institutions[participant.institution]} · ${c.roles[role][participant.gender]}` : ''}
				</span>
			</div>
			<div className="fed-read-chips">
				<span>{c.sourceKinds[signal.sourceKind]}</span>
				<span>{c.evidenceTypes[signal.evidence]}</span>
				<span>{c.confidence}: {c.confidenceLevels[signal.confidence]}</span>
			</div>

			{primary ? (
				<section className="fed-read-section" aria-label={c.quotes}>
					<h4>{c.quotes}</h4>
					<QuoteBlock original={primary.original} translation={primary.translation} translationLabel={c.translation} />
					{more.length > 0 ? (
						<details className="fed-more-quotes">
							<summary>{c.moreQuotes} ({more.length})</summary>
							{more.map((quote) => (
								<QuoteBlock key={quote.original} original={quote.original} translation={quote.translation} translationLabel={c.translation} />
							))}
						</details>
					) : null}
				</section>
			) : null}

			<section className="fed-read-section" aria-labelledby="fed-read-why">
				<h4 id="fed-read-why">{c.why}</h4>
				<p>{signal.analysis.summary}</p>
				<p>{signal.analysis.depth}</p>
			</section>

			<section className="fed-read-section" aria-label={c.dimensions}>
				<h4>{c.dimensions}</h4>
				<div className="fed-components">
					{FED_COMPONENTS.map((component) => {
						const value = signal.components[component];
						const direction = value >= 60 ? 'hawkish' : value < 40 ? 'dovish' : 'neutral';
						return (
							<div className="fed-component" key={component}>
								<span className="fed-component-label">{c.dimensionLabels[component]}</span>
								<span className="fed-component-track" aria-hidden="true">
									<i className={`is-${direction}`} style={{ width: `${value}%` }} />
								</span>
								<strong>{value}</strong>
							</div>
						);
					})}
				</div>
			</section>

			<footer className="fed-read-source">
				<div className="fed-read-source-head">
					<span>{c.source}: {signal.outlet}</span>
					<a href={signal.sourceUrl} target="_blank" rel="noreferrer">
						{c.sourceLink.replace('{outlet}', signal.outlet)}
						<ArrowUpRight size={14} aria-hidden="true" />
					</a>
				</div>
				{signal.sourceNote ? <p>{signal.sourceNote}</p> : null}
			</footer>
		</aside>
	);
}
