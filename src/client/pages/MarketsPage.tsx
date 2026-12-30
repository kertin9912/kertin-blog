import MacroCards from '../components/MacroCards';
import MarketPulse from '../components/MarketPulse';
import MarketPriceChart from '../components/MarketPriceChart';
import StrategyBScorecard from '../components/StrategyBScorecard';
import UsMacroDashboard from '../components/UsMacroDashboard';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

export default function MarketsPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	return (
		<main id="main" className="markets-page" aria-labelledby="markets-title">
			<div className="container">
				<h1 id="markets-title" className="sr-only">{c.markets.title}</h1>
				<MarketPriceChart locale={locale} />
				<MarketPulse locale={locale} />
				<StrategyBScorecard locale={locale} />
				<MacroCards locale={locale} />
				<UsMacroDashboard locale={locale} />
			</div>
		</main>
	);
}
