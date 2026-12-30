import { Landmark } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CountdownDisplay } from '@kertin/zeact/countdown';
import type { MarketCalendarMarket } from '../../shared/marketPulse';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import {
	formatMarketCountdown,
	formatMarketDateTime,
	futuresMarketState,
	marketState,
	zonedClockParts,
	type MarketSessionNote,
	type MarketSessionState,
} from '../lib/marketPulse';
import { useMarketSessions } from '../lib/useMarketPulse';

type SessionsCopy = ReturnType<typeof getCopy>['marketPulse']['sessions'];

function noteText(note: MarketSessionNote | undefined, copy: SessionsCopy) {
	if (!note) return '';
	if (note.kind === 'weekend') return copy.notes.weekend;
	if (note.kind === 'early-close') return copy.notes.earlyClose;
	if (note.kind === 'midday') return copy.notes.midday;
	if (note.kind === 'maintenance') return copy.notes.maintenance;
	if (note.kind === 'holiday') return note.holiday;
	const label = note.earlyClose ? copy.notes.earlyClose : note.holiday ?? '';
	return copy.notes.cmeHours.replace('{label}', label);
}

function MarketStatus({ session, copy, locale }: { session: MarketSessionState; copy: SessionsCopy; locale: Locale }) {
	const label = session.status === 'break'
		? session.breakKind === 'futures' ? copy.futuresBreak : copy.status.break
		: copy.status[session.status];
	const note = noteText(session.note, copy);
	return (
		<>
			<div className={`market-session-status ${session.status}`}>
				<span><i aria-hidden="true" />{label}</span>
				<strong>{copy.actions[session.action]} <b>{formatMarketCountdown(session.countdownMs)}</b></strong>
			</div>
			<p className="market-session-target">
				<time dateTime={session.targetAt.toISOString()}>{formatMarketDateTime(session.targetAt, session.timeZone, locale)}</time>
				{note ? <><b aria-hidden="true">·</b><span>{note}</span></> : null}
			</p>
		</>
	);
}

function ClockRow({ market, now, copy, locale }: { market: MarketCalendarMarket; now: Date; copy: SessionsCopy; locale: Locale }) {
	const clock = zonedClockParts(now, market.timeZone, locale);
	const session = marketState(now, market);
	const time = `${clock.hour}:${clock.minute}:${clock.second}`;
	return (
		<li className="market-session-row">
			<div className="market-session-head">
				<div className="market-session-place">
					<strong>{market.city}</strong>
					<span>{market.code}</span>
				</div>
				<small className="market-session-date">{clock.date} · {clock.zone}</small>
			</div>
			<time className="market-session-clock" dateTime={now.toISOString()}>
				<CountdownDisplay
					value={{ hours: Number(clock.hour), minutes: Number(clock.minute), seconds: Number(clock.second) }}
					showDays={false}
					showLabels={false}
					size="md"
					ariaLabel={copy.clockAria.replace('{city}', market.city).replace('{time}', time).replace('{zone}', clock.zone)}
				/>
			</time>
			<MarketStatus session={session} copy={copy} locale={locale} />
		</li>
	);
}

function FuturesRow({ nyse, now, copy, locale }: { nyse: MarketCalendarMarket; now: Date; copy: SessionsCopy; locale: Locale }) {
	const session = futuresMarketState(now, nyse);
	return (
		<li className="market-session-row market-session-futures">
			<div className="market-session-head">
				<div className="market-session-place">
					<strong>{copy.futuresTitle}</strong>
					<span>{copy.futuresCode}</span>
				</div>
				<small className="market-session-date">{copy.futuresHours}</small>
			</div>
			<MarketStatus session={session} copy={copy} locale={locale} />
		</li>
	);
}

export default function MarketSessions({ locale }: { locale: Locale }) {
	const copy = getCopy(locale).marketPulse.sessions;
	const { data, loading, failed, retry } = useMarketSessions();
	const [now, setNow] = useState(() => new Date());

	useEffect(() => {
		let intervalId: number | undefined;
		const timeoutId = window.setTimeout(() => {
			setNow(new Date());
			intervalId = window.setInterval(() => setNow(new Date()), 1_000);
		}, 1_000 - (Date.now() % 1_000));
		return () => {
			window.clearTimeout(timeoutId);
			if (intervalId !== undefined) window.clearInterval(intervalId);
		};
	}, []);

	const markets = data?.markets ?? [];
	const nyse = markets.find((market) => market.code === 'NYSE');

	return (
		<section className="macro-card market-pulse-card" aria-labelledby="market-sessions-title" aria-busy={loading && !data}>
			<header className="macro-card-header market-pulse-header">
				<div>
					<p className="macro-eyebrow"><Landmark size={12} aria-hidden="true" />{copy.eyebrow}</p>
					<h2 id="market-sessions-title" className="macro-title">{copy.title}</h2>
				</div>
				<span className="market-pulse-meta market-pulse-meta-live">{copy.live}</span>
			</header>
			<div className="market-pulse-body">
				{data ? (
					<>
						{nyse ? (
							<ul className="market-session-list">
								<FuturesRow nyse={nyse} now={now} copy={copy} locale={locale} />
								{markets.map((market) => <ClockRow key={market.code} market={market} now={now} copy={copy} locale={locale} />)}
							</ul>
						) : (
							<p className="market-pulse-status" role="alert">{copy.error}</p>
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
