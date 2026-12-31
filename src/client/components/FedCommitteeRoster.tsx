import {
	FED_PARTICIPANTS,
	fedScoreBand,
	type FedParticipantId,
	type FedSignalView,
} from '../../shared/fedSentiment';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

export default function FedCommitteeRoster({
	locale,
	signals,
	selected,
	onSelect,
}: {
	locale: Locale;
	signals: FedSignalView[];
	selected: FedParticipantId | null;
	onSelect: (id: FedParticipantId | null) => void;
}) {
	const c = getCopy(locale).fedSentiment;

	return (
		<section className="fed-roster-section" aria-labelledby="fed-roster-title">
			<div className="fed-section-heading">
				<div>
					<h2 id="fed-roster-title">{c.rosterTitle}</h2>
					<p>{c.rosterSubtitle}</p>
				</div>
				<div className="fed-roster-controls" role="group" aria-label={c.rosterFilterLabel}>
					<button type="button" className="fed-roster-all" aria-pressed={selected === null} onClick={() => onSelect(null)}>
						{c.rosterAll}
					</button>
				</div>
			</div>
			<div className="fed-roster">
				{FED_PARTICIPANTS.map((participant) => {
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
