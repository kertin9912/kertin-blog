import { CalendarClock, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Countdown, countdownValue } from '@kertin/zeact/countdown';
import { getCopy } from '../lib/i18n';
import { HTML_LANG, type Locale } from '../lib/locale';
import { formatMarketEventDate, upcomingMarketEvents } from '../lib/marketPulse';
import { useMarketEvents } from '../lib/useMarketPulse';

const INITIAL_EVENT_COUNT = 5;
const EVENT_BATCH_SIZE = 3;

export default function MarketEventCountdown({ locale }: { locale: Locale }) {
	const copy = getCopy(locale).marketPulse.events;
	const pluralRules = new Intl.PluralRules(HTML_LANG[locale]);
	const countUnit = (count: number | undefined, forms: { one: string; other: string }) => {
		const value = count ?? 0;
		return `${value} ${forms[pluralRules.select(value) === 'one' ? 'one' : 'other']}`;
	};
	const { data, loading, failed, retry } = useMarketEvents();
	const [now, setNow] = useState(() => Date.now());
	const [visibleCount, setVisibleCount] = useState(INITIAL_EVENT_COUNT);

	useEffect(() => {
		let intervalId: number | undefined;
		const timeoutId = window.setTimeout(() => {
			setNow(Date.now());
			intervalId = window.setInterval(() => setNow(Date.now()), 1_000);
		}, 1_000 - (Date.now() % 1_000));
		return () => {
			window.clearTimeout(timeoutId);
			if (intervalId !== undefined) window.clearInterval(intervalId);
		};
	}, []);

	const events = upcomingMarketEvents(now, data?.events ?? []);
	const visibleEvents = events.slice(0, visibleCount);
	const hiddenEventCount = Math.max(0, events.length - visibleCount);
	const nextBatchCount = Math.min(EVENT_BATCH_SIZE, hiddenEventCount);

	return (
		<section className="macro-card market-pulse-card market-event-card" aria-labelledby="market-countdown-title" aria-busy={loading && !data}>
			<header className="macro-card-header market-pulse-header">
				<div>
					<p className="macro-eyebrow"><CalendarClock size={12} aria-hidden="true" />{copy.eyebrow}</p>
					<h2 id="market-countdown-title" className="macro-title">{copy.title}</h2>
				</div>
				<span className="market-pulse-meta">{copy.timezone}</span>
			</header>
			<div className="market-pulse-body">
				{data ? (
					<>
						{events.length > 0 ? (
							<>
								<ol className="market-event-list">
									{visibleEvents.map((event, index) => {
										const startsAt = Date.parse(event.startsAt);
										const parts = countdownValue(startsAt - now);
										const badge = (event.badge ?? copy.categories[event.category]).trim();
										const sourceLabel = copy.sourceAria.replace('{title}', event.title);
										const timerLabel = copy.timerAria
											.replace('{title}', event.title)
											.replace('{days}', countUnit(parts.days, copy.unitNames.days))
											.replace('{hours}', countUnit(parts.hours, copy.unitNames.hours))
											.replace('{minutes}', countUnit(parts.minutes, copy.unitNames.minutes))
											.replace('{seconds}', countUnit(parts.seconds, copy.unitNames.seconds));
										return (
											<li key={event.id} className={`market-event-item${index === 0 ? ' next' : ''}`}>
												<div className="market-event-copy">
													<div className="market-event-meta">
														<span className={`market-event-badge ${event.category}`}>{badge}</span>
														{event.sourceUrl ? (
															<a className="market-event-source" href={event.sourceUrl} target="_blank" rel="noreferrer" aria-label={sourceLabel}>
																<ExternalLink size={12} aria-hidden="true" />
															</a>
														) : null}
													</div>
													<strong className="market-event-title">{event.title}</strong>
													<p className="market-event-detail">{event.detail}</p>
													<time className="market-event-date" dateTime={event.startsAt}>{formatMarketEventDate(event.startsAt, locale)}</time>
												</div>
												<div className="market-event-timer">
													<Countdown target={startsAt} now={now} size="sm" showDays labels={copy.units} ariaLabel={timerLabel} />
												</div>
											</li>
										);
									})}
								</ol>
								{hiddenEventCount > 0 ? (
									<button
										type="button"
										className="market-event-more"
										aria-expanded={visibleCount > INITIAL_EVENT_COUNT}
										onClick={() => setVisibleCount((count) => count + EVENT_BATCH_SIZE)}
									>
										<ChevronDown size={14} aria-hidden="true" />
										{copy.showNext.replace('{count}', String(nextBatchCount)).replace('{hidden}', String(hiddenEventCount))}
									</button>
								) : visibleCount > INITIAL_EVENT_COUNT ? (
									<button type="button" className="market-event-more" aria-expanded="true" onClick={() => setVisibleCount(INITIAL_EVENT_COUNT)}>
										<ChevronUp size={14} aria-hidden="true" />
										{copy.showFewer}
									</button>
								) : null}
							</>
						) : (
							<p className="market-pulse-status" role="status">{copy.empty}</p>
						)}
						{data.stale ? <p className="market-pulse-stale" role="status">{copy.stale}</p> : null}
					</>
				) : failed ? (
					<div className="market-pulse-status" role="alert">
						<span>{copy.error}</span>
						<button type="button" className="market-pulse-retry" onClick={retry}>{copy.retry}</button>
					</div>
				) : (
					<p className="market-pulse-status" role="status">{copy.loading}</p>
				)}
			</div>
		</section>
	);
}
