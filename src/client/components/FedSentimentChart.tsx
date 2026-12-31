import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
	addFedDays,
	fedDateMs,
	fedParticipant,
	fedScoreBand,
	type FedRange,
	type FedSeriesPoint,
	type FedSignalView,
} from '../../shared/fedSentiment';
import { formatListDate, formatMonthDay, formatMonthYear } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

const TICKS = [0, 25, 50, 75, 100];
const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 400;

type Point = {
	signal: FedSignalView;
	x: number;
	y: number;
};

function dateTicks(start: string, end: string) {
	const startMs = fedDateMs(start);
	const endMs = fedDateMs(end);
	if (endMs <= startMs) return [end];
	return Array.from({ length: 5 }, (_, index) => new Date(startMs + ((endMs - startMs) * index) / 4).toISOString().slice(0, 10));
}

function pointerPosition(event: PointerEvent<HTMLDivElement>) {
	const rect = event.currentTarget.getBoundingClientRect();
	if (rect.width === 0 || rect.height === 0) return null;
	return {
		x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
		top: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
		width: rect.width,
		height: rect.height,
	};
}

export default function FedSentimentChart({
	locale,
	windowSignals,
	visibleSignals,
	series,
	showIndex,
	activeSignalId,
	asOf,
	range,
	onSelect,
}: {
	locale: Locale;
	windowSignals: FedSignalView[];
	visibleSignals: FedSignalView[];
	series: FedSeriesPoint[];
	showIndex: boolean;
	activeSignalId: string | null;
	asOf: string;
	range: FedRange;
	onSelect: (id: string) => void;
}) {
	const c = getCopy(locale).fedSentiment;
	const plotRef = useRef<HTMLDivElement>(null);
	const [tipVisible, setTipVisible] = useState(false);
	const domainStart = useMemo(() => {
		if (range === 'all') return series[0]?.date ?? windowSignals[0]?.date ?? asOf;
		return addFedDays(asOf, range === '90d' ? -90 : -30);
	}, [asOf, range, series, windowSignals]);

	const geometry = useMemo(() => {
		const startMs = fedDateMs(domainStart);
		const endMs = fedDateMs(asOf);
		const span = Math.max(1, endMs - startMs);
		const x = (date: string) => Math.min(1, Math.max(0, (fedDateMs(date) - startMs) / span));
		const ordered = [...visibleSignals].sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id));
		const groups = new Map<string, FedSignalView[]>();
		for (const signal of ordered) {
			const group = groups.get(signal.date) ?? [];
			group.push(signal);
			groups.set(signal.date, group);
		}
		const points: Point[] = [];
		for (const signal of ordered) {
			const group = groups.get(signal.date)!;
			const rank = group.findIndex((item) => item.id === signal.id);
			const spread = group.length > 1 ? 0.022 / (group.length - 1) : 0;
			const dx = (rank - (group.length - 1) / 2) * spread;
			points.push({ signal, x: Math.min(0.995, Math.max(0.005, x(signal.date) + dx)), y: signal.score / 100 });
		}
		const clippedSeries = series.filter((point) => point.date >= domainStart && point.date <= asOf);
		const line = clippedSeries.length > 1
			? clippedSeries.map((point, index) => `${index === 0 ? 'M' : 'L'}${(x(point.date) * VIEW_WIDTH).toFixed(2)} ${((1 - point.index / 100) * VIEW_HEIGHT).toFixed(2)}`).join(' ')
			: '';
		return { x, points, ordered, line };
	}, [asOf, domainStart, series, visibleSignals]);

	const active = geometry.points.find((point) => point.signal.id === activeSignalId) ?? geometry.points[geometry.points.length - 1] ?? null;
	const activeParticipant = active ? fedParticipant(active.signal.participantId) : null;
	const tickDates = dateTicks(domainStart, asOf);
	const longSpan = fedDateMs(asOf) - fedDateMs(domainStart) > 400 * 86_400_000;

	const chooseAt = (clientX: number, clientY: number) => {
		const node = plotRef.current;
		if (!node || geometry.points.length === 0) return;
		const rect = node.getBoundingClientRect();
		const nx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
		const ny = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
		let nearest = geometry.points[0]!;
		if (showIndex) {
			// The clean committee chart is scanned across time: whichever date is
			// closest to the pointer reveals that appearance. A 2D hit test would
			// jump between dates because appearance scores sit far from the line.
			let bestX = Number.POSITIVE_INFINITY;
			let bestY = Number.POSITIVE_INFINITY;
			for (const point of geometry.points) {
				const dx = Math.abs(point.x - nx);
				const dy = Math.abs(1 - point.y - ny);
				if (dx < bestX - 0.000001 || (Math.abs(dx - bestX) <= 0.000001 && dy < bestY)) {
					bestX = dx;
					bestY = dy;
					nearest = point;
				}
			}
		} else {
			let bestDistance = Number.POSITIVE_INFINITY;
			for (const point of geometry.points) {
				const dx = (point.x - nx) * rect.width;
				const dy = ((1 - point.y) - ny) * rect.height;
				const distance = dx * dx + dy * dy;
				if (distance < bestDistance) {
					bestDistance = distance;
					nearest = point;
				}
			}
		}
		if (nearest.signal.id !== activeSignalId) onSelect(nearest.signal.id);
	};

	const selectFromPointer = (event: PointerEvent<HTMLDivElement>) => {
		const position = pointerPosition(event);
		if (!position) return;
		chooseAt(event.clientX, event.clientY);
		setTipVisible(true);
	};

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (geometry.ordered.length === 0) return;
		const currentIndex = geometry.ordered.findIndex((signal) => signal.id === activeSignalId);
		const index = currentIndex < 0 ? geometry.ordered.length - 1 : currentIndex;
		let next = index;
		if (event.key === 'ArrowLeft') next = Math.max(0, index - 1);
		else if (event.key === 'ArrowRight') next = Math.min(geometry.ordered.length - 1, index + 1);
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = geometry.ordered.length - 1;
		else if (event.key === 'Escape') {
			setTipVisible(false);
			return;
		} else return;
		event.preventDefault();
		setTipVisible(true);
		if (geometry.ordered[next]!.id !== activeSignalId) onSelect(geometry.ordered[next]!.id);
	};

	return (
		<div className="fed-chart">
			<div className="fed-chart-plot">
				<div className="fed-chart-y-axis" aria-hidden="true">
					{TICKS.map((tick) => (
						<span key={tick} style={{ top: `${100 - tick}%` }}>{tick}</span>
					))}
				</div>
				<div
					ref={plotRef}
					className="fed-chart-canvas"
					role="group"
					aria-label={c.chartAria.replace('{count}', String(geometry.points.length)).replace('{start}', formatListDate(domainStart, locale)).replace('{end}', formatListDate(asOf, locale))}
					aria-describedby="fed-chart-hint"
					tabIndex={0}
					onPointerMove={(event) => { if (event.pointerType === 'mouse') selectFromPointer(event); }}
					onPointerDown={selectFromPointer}
					onPointerLeave={() => setTipVisible(false)}
					onKeyDown={onKeyDown}
					onFocus={() => setTipVisible(true)}
					onBlur={() => setTipVisible(false)}
				>
					<svg className="fed-chart-svg" viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
						{TICKS.filter((tick) => tick !== 50).map((tick) => (
							<line key={tick} className="fed-chart-grid" x1="0" x2={VIEW_WIDTH} y1={VIEW_HEIGHT * (1 - tick / 100)} y2={VIEW_HEIGHT * (1 - tick / 100)} vectorEffect="non-scaling-stroke" />
						))}
						<line className="fed-chart-midline" x1="0" x2={VIEW_WIDTH} y1={VIEW_HEIGHT / 2} y2={VIEW_HEIGHT / 2} vectorEffect="non-scaling-stroke" />
						{tipVisible && active ? (
							<line className="fed-chart-guide" x1={active.x * VIEW_WIDTH} x2={active.x * VIEW_WIDTH} y1="0" y2={VIEW_HEIGHT} vectorEffect="non-scaling-stroke" />
						) : null}
						{showIndex && geometry.line ? <path className="fed-chart-line" d={geometry.line} vectorEffect="non-scaling-stroke" /> : null}
					</svg>
					{!showIndex ? geometry.points.map((point) => (
						<span
							key={point.signal.id}
							className={`fed-chart-dot band-${fedScoreBand(point.signal.score)}${point.signal.id === active?.signal.id ? ' is-active' : ''}`}
							style={{ left: `${point.x * 100}%`, top: `${(1 - point.y) * 100}%` }}
							aria-hidden="true"
						/>
					)) : null}
					{showIndex && tipVisible && active ? (
						<span
							className={`fed-chart-dot band-${fedScoreBand(active.signal.score)} is-active`}
							style={{ left: `${active.x * 100}%`, top: `${(1 - active.y) * 100}%` }}
							aria-hidden="true"
						/>
					) : null}
					{!geometry.points.length ? <p className="fed-chart-empty">{c.noReadings}</p> : null}
					{tipVisible && active && activeParticipant ? (
						<div
							className="fed-chart-tip"
							style={{ left: `clamp(150px, ${(active.x * 100).toFixed(1)}%, calc(100% - 150px))` }}
							aria-hidden="true"
						>
							<div className="fed-chart-tip-head">
								<span>{activeParticipant.name} · {formatListDate(active.signal.date, locale)}</span>
								<strong>{active.signal.score}</strong>
							</div>
							<p className="fed-chart-tip-title">{active.signal.title}</p>
							{active.signal.quotes[0] ? <blockquote>“{active.signal.quotes[0].original}”</blockquote> : null}
							<p className="fed-chart-tip-summary">{active.signal.analysis.summary}</p>
						</div>
					) : null}
				</div>
				<div className="fed-chart-x-axis" aria-hidden="true">
					{tickDates.map((date) => (
						<span key={date}>{longSpan ? formatMonthYear(date, locale) : formatMonthDay(date, locale)}</span>
					))}
				</div>
			</div>
			<div className="fed-chart-legend">
				{showIndex && geometry.line ? <span><i className="fed-legend-line" aria-hidden="true" />{c.legendIndex}</span> : null}
				<span><i className="fed-legend-midline" aria-hidden="true" />{c.legendNeutral}</span>
				{!showIndex ? <span><i className="fed-legend-dot" aria-hidden="true" />{c.legendDots}</span> : null}
				<span className="fed-chart-hint" id="fed-chart-hint">{c.chartHint}</span>
			</div>
			<p className="sr-only" aria-live="polite">
				{active && activeParticipant ? `${activeParticipant.name}, ${formatListDate(active.signal.date, locale)} — ${active.signal.score}/100, ${c.bands[fedScoreBand(active.signal.score)]}.` : ''}
			</p>
		</div>
	);
}
