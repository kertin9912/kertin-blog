import type { Locale } from '../lib/locale';
import MarketEventCountdown from './MarketEventCountdown';
import MarketSessions from './MarketSessions';

export default function MarketPulse({ locale }: { locale: Locale }) {
	return (
		<div className="market-pulse">
			<div className="market-pulse-grid">
				<MarketSessions locale={locale} />
				<MarketEventCountdown locale={locale} />
			</div>
		</div>
	);
}
