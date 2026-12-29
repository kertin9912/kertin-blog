import type { Locale } from '../lib/locale';
import GdpNowCard from './GdpNowCard';
import InflationNowcastCard from './InflationNowcastCard';

export default function MacroCards({ locale }: { locale: Locale }) {
	return (
		<div className="market-macro">
			<InflationNowcastCard locale={locale} />
			<GdpNowCard locale={locale} />
		</div>
	);
}
