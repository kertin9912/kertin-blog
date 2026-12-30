import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { MARKET_SYMBOLS, type MarketSymbol } from '../../shared/marketChart';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import {
	MARKET_RANGES,
	filterMarketRange,
	formatMarketAxisDate,
	formatMarketPercent,
	formatMarketPrice,
	marketAxisIndexes,
	marketDailyMove,
	marketDirection,
	marketPerformance,
	marketPriceTicks,
	type MarketRange,
} from '../lib/marketChart';
import type { Locale } from '../lib/locale';
import { useMarketChart } from '../lib/useMarketChart';
import MarketContextPanel from './MarketContextPanel';

const CHART_WIDTH = 800;
const CHART_HEIGHT = 260;

export default function MarketPriceChart({ locale }: { locale: Locale }) {
	const c = getCopy(locale).market;
	const [symbol, setSymbol] = useState<MarketSymbol>('QQQ');
	const [range, setRange] = useState<MarketRange>('1Y');
	const [hoverIndex, setHoverIndex] = useState<number | null>(null);
	const { data, loading, failed, retry } = useMarketChart(symbol);

	const points = useMemo(() => (data ? filterMarketRange(data.points, range) : []), [data, range]);
	const ticks = useMemo(() => marketPriceTicks(points), [points]);
	const axisIndexes = marketAxisIndexes(points.length);
	const latestPoint = data && data.points.length > 0 ? data.points[data.points.length - 1]! : null;
	const daily = data ? marketDailyMove(data.points) : null;
	const performance = marketPerformance(points);
	const hoverPoint = hoverIndex !== null ? points[hoverIndex] ?? null : null;

	const top = ticks[0] ?? 0;
	const bottom = ticks[ticks.length - 1] ?? 1;
	const yFor = (close: number) => {
		if (top === bottom) return CHART_HEIGHT / 2;
		return ((top - close) / (top - bottom)) * CHART_HEIGHT;
	};
	const xFor = (index: number) => (points.length <= 1 ? CHART_WIDTH / 2 : (index / (points.length - 1)) * CHART_WIDTH);
	const path = useMemo(
		() => points.map((point, index) => `${index === 0 ? 'M' : 'L'}${xFor(index).toFixed(2)} ${yFor(point.close).toFixed(2)}`).join(' '),
		// xFor/yFor are pure functions of points and ticks.
		[points, ticks],
	);

	const delta = daily
		? `${daily.change > 0 ? '+' : daily.change < 0 ? '−' : ''}${formatMarketPrice(Math.abs(daily.change))}`
		: '—';
	const changeText = daily ? `${delta} (${formatMarketPercent(daily.percent)})` : '—';
	const direction = marketDirection(daily?.percent);
	const summary = data && points.length > 0
		? c.summary
			.replace('{symbol}', data.symbol)
			.replace('{start}', formatListDate(points[0]!.date, locale))
			.replace('{end}', formatListDate(points[points.length - 1]!.date, locale))
			.replace('{price}', latestPoint ? formatMarketPrice(latestPoint.close) : '—')
			.replace('{change}', changeText)
			.replace('{range}', c.ranges[range])
			.replace('{returnValue}', formatMarketPercent(performance))
		: '';
	const chooseSymbol = (next: MarketSymbol) => {
		setSymbol(next);
		setHoverIndex(null);
	};
	const chooseRange = (next: MarketRange) => {
		setRange(next);
		setHoverIndex(null);
	};
	const setHoverFromPointer = (event: PointerEvent<HTMLDivElement>) => {
		if (points.length === 0) return;
		const rect = event.currentTarget.getBoundingClientRect();
		const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
		setHoverIndex(points.length <= 1 ? 0 : Math.round(ratio * (points.length - 1)));
	};
	const onChartKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (points.length === 0) return;
		const current = hoverIndex ?? points.length - 1;
		let next = current;
		if (event.key === 'ArrowLeft') next = Math.max(0, current - 1);
		else if (event.key === 'ArrowRight') next = Math.min(points.length - 1, current + 1);
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = points.length - 1;
		else if (event.key === 'Escape') {
			setHoverIndex(null);
			return;
		} else return;
		event.preventDefault();
		setHoverIndex(next);
	};
	const hoverLeft = hoverPoint ? `${(xFor(hoverIndex ?? 0) / CHART_WIDTH) * 100}%` : '50%';
	const hoverTop = hoverPoint ? `${(yFor(hoverPoint.close) / CHART_HEIGHT) * 100}%` : '50%';
	const tooltipLeft = hoverPoint
		? `${Math.min(88, Math.max(12, (xFor(hoverIndex ?? 0) / CHART_WIDTH) * 100))}%`
		: '50%';

	return (
		<section className="market-price" aria-labelledby="market-price-title">
			<div className="market-heading">
				<div className="market-heading-copy">
					<h2 id="market-price-title">{c.title}</h2>
				</div>
				<div className="market-symbols" role="group" aria-label={c.symbolLabel}>
					{MARKET_SYMBOLS.map((code) => (
						<button
							key={code}
							type="button"
							className="market-symbol"
							aria-pressed={code === symbol}
							onClick={() => chooseSymbol(code)}
						>
							{code}
						</button>
					))}
				</div>
			</div>
			<div className="market-card">
				{loading ? (
					<div className="market-card-status" role="status">
						<span>{c.loading}</span>
					</div>
				) : failed || !data ? (
					<div className="market-card-status" role="alert">
						<span>{c.error}</span>
						<button type="button" className="market-retry" onClick={retry}>{c.retry}</button>
					</div>
				) : (
					<>
						<header className="market-card-header">
							<div className="market-identity">
								<strong>{data.symbol}</strong>
								<span>{data.name}</span>
							</div>
							<div className="market-quote" aria-live="polite" aria-atomic="true">
								<span className="market-quote-label">{c.latestClose}</span>
								<strong className="market-last">{latestPoint ? formatMarketPrice(latestPoint.close) : '—'}</strong>
								<span className={`market-change market-change-${direction}`}>{changeText}</span>
							</div>
						</header>
						<div className="market-chart-plot">
							<div
							className="market-chart-canvas"
							role="group"
							aria-label={`${summary} ${c.hoverHint}`.trim()}
							tabIndex={0}
							onPointerMove={setHoverFromPointer}
							onPointerLeave={() => setHoverIndex(null)}
							onFocus={() => setHoverIndex((current) => current ?? Math.max(0, points.length - 1))}
							onBlur={() => setHoverIndex(null)}
							onKeyDown={onChartKeyDown}
						>
							<svg
								className="market-chart-svg"
								viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
								preserveAspectRatio="none"
								aria-hidden="true"
								focusable="false"
							>
								{ticks.map((_, index) => {
									const y = ticks.length <= 1 ? CHART_HEIGHT / 2 : (index / (ticks.length - 1)) * CHART_HEIGHT;
									return <line key={index} className="market-grid-line" x1="0" x2={CHART_WIDTH} y1={y} y2={y} vectorEffect="non-scaling-stroke" />;
								})}
								{points.length > 1 ? <path className="market-line" d={path} vectorEffect="non-scaling-stroke" /> : null}
								{hoverPoint ? (
									<line className="market-crosshair" x1={xFor(hoverIndex ?? 0)} x2={xFor(hoverIndex ?? 0)} y1="0" y2={CHART_HEIGHT} vectorEffect="non-scaling-stroke" />
								) : null}
							</svg>
							{latestPoint ? (
								<span
									className="market-dot market-dot-last"
									style={{ left: `${(xFor(points.length - 1) / CHART_WIDTH) * 100}%`, top: `${(yFor(latestPoint.close) / CHART_HEIGHT) * 100}%` }}
									aria-hidden="true"
								/>
							) : null}
							{hoverPoint ? (
								<>
									<span className="market-dot market-dot-hover" style={{ left: hoverLeft, top: hoverTop }} aria-hidden="true" />
									<div className="market-tooltip" style={{ left: tooltipLeft }} aria-hidden="true">
										<span>{formatListDate(hoverPoint.date, locale)}</span>
										<strong>{formatMarketPrice(hoverPoint.close)}</strong>
									</div>
								</>
							) : null}
						</div>
							<div className="market-chart-y-axis" aria-hidden="true">
								{ticks.map((tick, index) => (
									<span key={index} style={{ top: `${ticks.length <= 1 ? 50 : (index / (ticks.length - 1)) * 100}%` }}>
										{formatMarketPrice(tick)}
									</span>
								))}
							</div>
							<div className="market-chart-x-axis" aria-hidden="true">
								{axisIndexes.map((index) => (
									<span key={index}>{formatMarketAxisDate(points[index]!.date, locale, range)}</span>
								))}
							</div>
						</div>
						<p className="sr-only" aria-live="polite">
							{hoverPoint ? `${formatListDate(hoverPoint.date, locale)} — ${formatMarketPrice(hoverPoint.close)}` : ''}
						</p>
						{data.stale ? <p className="market-stale" role="status">{c.stale}</p> : null}
						<div className="market-controls">
							<div className="market-ranges" role="group" aria-label={c.rangeLabel}>
								{MARKET_RANGES.map((code) => (
									<button
										key={code}
										type="button"
										className="market-range"
										aria-pressed={code === range}
										onClick={() => chooseRange(code)}
									>
										{c.ranges[code]}
									</button>
								))}
							</div>
							<span className={`market-range-return market-change-${marketDirection(performance)}`}>
								{c.rangeReturn.replace('{range}', c.ranges[range])} {formatMarketPercent(performance)}
							</span>
						</div>
						<MarketContextPanel context={data.context} symbol={data.symbol} locale={locale} />
						<footer className="market-card-footer">
							<span>{c.asOf.replace('{date}', formatListDate(data.asOf, locale))}</span>
							<span>{c.source}</span>
						</footer>
					</>
				)}
			</div>
		</section>
	);
}
