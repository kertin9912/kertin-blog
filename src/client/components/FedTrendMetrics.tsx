import { FED_FLOW_WINDOW_DAYS, type FedPayload } from '../../shared/fedSentiment';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

export default function FedTrendMetrics({ locale, data }: { locale: Locale; data: FedPayload }) {
	const c = getCopy(locale).fedSentiment;
	const change = data.changeSinceLastMeeting;
	const changeText = `${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(change).toFixed(2)}`;
	const changeTone = change > 0 ? 'is-hawkish' : change < 0 ? 'is-dovish' : 'is-neutral';
	const lastMeeting = formatListDate(data.lastMeeting, locale);

	return (
		<section className="fed-metrics-strip" aria-label={c.metricsLabel}>
			<article className="fed-metric">
				<p className="fed-metric-label">{c.metrics.dispersion}</p>
				<p className="fed-metric-value">{data.dispersion.toFixed(2)}</p>
				<p className="fed-metric-sub">{c.metrics.dispersionSub.replace('{count}', String(data.participantCount))}</p>
			</article>
			<article className="fed-metric">
				<p className="fed-metric-label">{c.metrics.flow}</p>
				<p className="fed-metric-value">{data.flow.toFixed(2)}</p>
				<p className="fed-metric-sub">{c.metrics.flowSub.replace('{days}', String(FED_FLOW_WINDOW_DAYS))}</p>
			</article>
			<article className="fed-metric">
				<p className="fed-metric-label">{c.metrics.sinceLastMeeting}</p>
				<p className={`fed-metric-value ${changeTone}`}>{changeText}</p>
				<p className="fed-metric-sub">{c.metrics.sinceLastMeetingSub.replace('{date}', lastMeeting)}</p>
			</article>
			<article className="fed-metric">
				<p className="fed-metric-label">{c.metrics.nextMeeting}</p>
				<p className="fed-metric-value fed-metric-date">{formatListDate(data.nextMeeting, locale)}</p>
				<p className="fed-metric-sub">
					{c.metrics.nextMeetingSub}
					{' '}
					<a href="https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" target="_blank" rel="noreferrer">
						{c.metrics.calendarLink}
					</a>
				</p>
			</article>
		</section>
	);
}
