import MarketsLayout from '../components/MarketsLayout';
import MarketPulse from '../components/MarketPulse';
import MarketPriceChart from '../components/MarketPriceChart';
import type { Locale } from '../lib/locale';

export default function MarketsPage({ locale }: { locale: Locale }) {
	return (
		<MarketsLayout locale={locale} page="markets">
			<MarketPriceChart locale={locale} />
			<MarketPulse locale={locale} />
		</MarketsLayout>
	);
}
