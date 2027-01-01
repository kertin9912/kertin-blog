import MacroCards from '../components/MacroCards';
import MarketsLayout from '../components/MarketsLayout';
import UsMacroDashboard from '../components/UsMacroDashboard';
import type { Locale } from '../lib/locale';

export default function MacroPage({ locale }: { locale: Locale }) {
	return (
		<MarketsLayout locale={locale} page="markets-macro">
			<MacroCards locale={locale} />
			<UsMacroDashboard locale={locale} />
		</MarketsLayout>
	);
}
