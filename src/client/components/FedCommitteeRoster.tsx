import {
	FED_PARTICIPANTS,
	fedScoreBand,
	type FedParticipantId,
	type FedParticipant,
	type FedSignalView,
} from '../../shared/fedSentiment';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

export default function FedCommitteeRoster({
	locale,
	signals,
	selected,
	onSelect,
	participants = FED_PARTICIPANTS,
	title,
	subtitle,
	variant = 'current',
	showAll = true,
}: {
	locale: Locale;
	signals: FedSignalView[];
	selected: FedParticipantId | null;
	onSelect: (id: FedParticipantId | null) => void;
	participants?: readonly FedParticipant[];
	title?: string;
	subtitle?: string;
	variant?: 'current' | 'former';
	showAll?: boolean;
}) {
	const c = getCopy(locale).fedSentiment;
	const headingId = `fed-roster-title-${variant}`;

	return (
		<section className={`fed-roster-section${variant === 'former' ? ' is-former' : ''}`} aria-labelledby={headingId}>
			<div className="fed-section-heading">
				<div>
					<h2 id={headingId}>{title ?? c.rosterTitle}</h2>
					<p>{subtitle ?? c.rosterSubtitle}</p>
				</div>
				{showAll ? (
					<div className="fed-roster-controls" role="group" aria-label={c.rosterFilterLabel}>
						<button type="button" className="fed-roster-all" aria-pressed={selected === null} onClick={() => onSelect(null)}>
							{c.rosterAll}
						</button>
					</div>
				) : null}
			</div>
			<div className="fed-roster">
				{participants.map((participant) => {
					const reads = signals.filter((signal) => signal.participantId === participant.id);
					const latest = reads[reads.length - 1];
					const band = latest ? fedScoreBand(latest.score) : 'neutral';
					const readLabel = reads.length === 1 ? c.rosterReadOne : c.rosterReadOther.replace('{count}', String(Math.max(0, reads.length)));
					return (
						<button
							key={participant.id}
							type="button"
							className="fed-member"
							aria-pressed={selected === participant.id}
							aria-label={latest
								? c.rosterAria.replace('{name}', participant.name).replace('{score}', String(latest.score)).replace('{reads}', readLabel)
								: participant.name}
							onClick={() => onSelect(selected === participant.id ? null : participant.id)}
						>
							<span className="fed-member-top">
								<span className="fed-member-vote">{c.voting[participant.voting]}</span>
								{latest ? <strong className={`fed-member-score band-${band}`}>{latest.score}</strong> : null}
							</span>
							<strong className="fed-member-name">{participant.name}</strong>
							<span className="fed-member-meta">{c.institutions[participant.institution]} · {c.roles[participant.role][participant.gender]}</span>
							<span className="fed-member-reads">{readLabel}</span>
						</button>
					);
				})}
			</div>
		</section>
	);
}
