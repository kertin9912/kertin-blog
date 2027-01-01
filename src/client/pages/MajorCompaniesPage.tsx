import MajorCompaniesScorecard from '../components/MajorCompaniesScorecard';
import MarketsLayout from '../components/MarketsLayout';
import type { Locale } from '../lib/locale';

export default function MajorCompaniesPage({ locale }: { locale: Locale }) {
	return (
		<MarketsLayout locale={locale} page="markets-major-companies">
			<MajorCompaniesScorecard locale={locale} />
		</MarketsLayout>
	);
}
