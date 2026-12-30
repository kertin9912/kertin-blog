import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import {
	MARKET_RETURN_BOUNDARIES,
	type MarketContext,
	type MarketSymbol,
} from '../../shared/marketChart';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import {
	formatMarketDate,
	formatMarketPercent,
	formatMarketPrice,
	marketDirection,
} from '../lib/marketChart';

function duration(days: number | null, copy: { days: string; day: string }) {
	if (days === null) return '—';
	return (days === 1 ? copy.day : copy.days).replace('{days}', String(days));
}

export default function MarketContextPanel({
	context,
	symbol,
	locale,
}: {
	context: MarketContext;
	symbol: MarketSymbol;
	locale: Locale;
}) {
	const copy = getCopy(locale).market.context;
	const drawdown = context.drawdownPercent;
	const depth = drawdown === null ? 0 : Math.min(100, Math.abs(drawdown));
	const athDays = context.daysSinceAth === null
		? '—'
		: context.daysSinceAth === 0
			? copy.athToday
			: (context.daysSinceAth === 1 ? copy.dayAgo : copy.daysAgo).replace('{days}', String(context.daysSinceAth));
	const ath = context.athPrice !== null && context.athDate !== null
		? copy.ath
			.replace('{price}', formatMarketPrice(context.athPrice))
			.replace('{date}', formatMarketDate(context.athDate, locale))
			.replace('{days}', athDays)
		: copy.unavailable;
	const returns = [
		{
			label: copy.returnSinceWarsh,
			startDate: MARKET_RETURN_BOUNDARIES.warsh,
			percent: context.warsh.percent,
			days: context.warsh.days,
		},
		{
			label: copy.returnSinceTrump,
			startDate: MARKET_RETURN_BOUNDARIES.trumpSecondTerm,
			percent: context.trumpSecondTerm.percent,
			days: context.trumpSecondTerm.days,
		},
	];

	return (
		<div className="market-context">
			<section className="market-context-card market-drawdown" aria-label={copy.drawdownAria.replace('{symbol}', symbol)}>
				<div className="market-context-heading">
					<span>{copy.drawdownLabel.replace('{symbol}', symbol)}</span>
					<strong className={`market-change-${marketDirection(drawdown)}`}>{formatMarketPercent(drawdown)}</strong>
				</div>
				<div
					className="market-context-meter"
					role="meter"
					aria-label={copy.drawdownAria.replace('{symbol}', symbol)}
					aria-valuemin={-100}
					aria-valuemax={0}
					aria-valuenow={drawdown ?? undefined}
				>
					<i style={{ width: `${depth}%` }} aria-hidden="true" />
				</div>
				<p className="market-context-ath">{ath}</p>
			</section>
			<section className="market-context-card market-tenure" aria-label={copy.returnsAria.replace('{symbol}', symbol)}>
				<p className="market-context-kicker">{copy.kicker.replace('{symbol}', symbol)}</p>
				{returns.map((item) => {
					const direction = marketDirection(item.percent);
					const Icon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus;
					return (
						<div className="market-context-return-row" key={item.startDate}>
							<span>
								<strong>{item.label}</strong>
								<small>
									{formatMarketDate(item.startDate, locale)} · {duration(item.days, copy)} · {copy.previousClose}
								</small>
							</span>
							<b className={`market-change-${direction}`}>
								<Icon size={13} aria-hidden="true" />
								{formatMarketPercent(item.percent)}
							</b>
						</div>
					);
				})}
			</section>
		</div>
	);
}
