import {
	STRATEGY_B_PRICE_DATE,
	STRATEGY_B_REVIEW_DATE,
	STRATEGY_B_TARGETS,
	strategyBUpside,
} from '../../shared/strategyB';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { formatMarketPercent, marketDirection } from '../lib/marketChart';

const TARGET_PRICE = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	maximumFractionDigits: 0,
});
const FORWARD_EPS = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

export default function StrategyBScorecard({ locale }: { locale: Locale }) {
	const copy = getCopy(locale).strategyB;

	return (
		<section className="macro-card strategy-b-scorecard" aria-labelledby="strategy-b-title">
			<header className="macro-card-header">
				<p className="macro-eyebrow">{copy.eyebrow}</p>
				<h2 id="strategy-b-title" className="macro-title">{copy.title}</h2>
				<p className="macro-intro">{copy.intro}</p>
			</header>
			<div className="macro-card-body">
				<ol className="strategy-b-grid">
					{STRATEGY_B_TARGETS.map((target) => {
						const upside = strategyBUpside(target);
						const rating = copy.ratings[target.rating];
						return (
							<li className="strategy-b-item" key={target.ticker}>
								<div className="strategy-b-head">
									<div className="strategy-b-company">
										<strong>{target.ticker}</strong>
										<span>{target.name}</span>
									</div>
									<span className={`strategy-b-rating strategy-b-rating-${target.rating}`}>{rating}</span>
								</div>
								<div className="strategy-b-values">
									<div>
										<span>{copy.target}</span>
										<strong>{TARGET_PRICE.format(target.targetPrice)}</strong>
									</div>
									<div>
										<span>{copy.upside}</span>
										<strong className={`market-change-${marketDirection(upside)}`}>{formatMarketPercent(upside)}</strong>
									</div>
								</div>
								<p className="strategy-b-basis">
									{copy.basis
										.replace('{eps}', FORWARD_EPS.format(target.eps))
										.replace('{multiple}', String(target.targetPE))}
								</p>
								<p className="strategy-b-release">{copy.latestRelease.replace('{period}', target.latestRelease)}</p>
							</li>
						);
					})}
				</ol>
				<details className="strategy-b-method">
					<summary>{copy.methodLabel}</summary>
					<p>{copy.methodIntro}</p>
					<ul>
						{copy.methodItems.map((item) => <li key={item}>{item}</li>)}
					</ul>
				</details>
			</div>
			<footer className="macro-card-footer">
				<span>
					{copy.footerLeft
						.replace('{date}', formatListDate(STRATEGY_B_REVIEW_DATE, locale))
						.replace('{priceDate}', formatListDate(STRATEGY_B_PRICE_DATE, locale))}
				</span>
				<span>{copy.footerRight}</span>
			</footer>
		</section>
	);
}
