import {
	MAJOR_COMPANIES_PRICE_DATE,
	MAJOR_COMPANIES_REVIEW_DATE,
	MAJOR_COMPANY_TARGETS,
	majorCompanyUpside,
} from '../../shared/majorCompanies';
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

export default function MajorCompaniesScorecard({ locale }: { locale: Locale }) {
	const copy = getCopy(locale).majorCompanies;

	return (
		<section className="macro-card major-companies-scorecard" aria-labelledby="major-companies-title">
			<header className="macro-card-header">
				<p className="macro-eyebrow">{copy.eyebrow}</p>
				<h2 id="major-companies-title" className="macro-title">{copy.title}</h2>
				<p className="macro-intro">{copy.intro}</p>
			</header>
			<div className="macro-card-body">
				<ol className="major-companies-grid">
					{MAJOR_COMPANY_TARGETS.map((target) => {
						const upside = majorCompanyUpside(target);
						const rating = copy.ratings[target.rating];
						return (
							<li className="major-companies-item" key={target.ticker}>
								<div className="major-companies-head">
									<div className="major-companies-company">
										<strong>{target.ticker}</strong>
										<span>{target.name}</span>
									</div>
									<span className={`major-companies-rating major-companies-rating-${target.rating}`}>{rating}</span>
								</div>
								<div className="major-companies-values">
									<div>
										<span>{copy.target}</span>
										<strong>{TARGET_PRICE.format(target.targetPrice)}</strong>
									</div>
									<div>
										<span>{copy.upside}</span>
										<strong className={`market-change-${marketDirection(upside)}`}>{formatMarketPercent(upside)}</strong>
									</div>
								</div>
								<p className="major-companies-basis">
									{copy.basis
										.replace('{eps}', FORWARD_EPS.format(target.eps))
										.replace('{multiple}', String(target.targetPE))}
								</p>
								<p className="major-companies-release">{copy.latestRelease.replace('{period}', target.latestRelease)}</p>
							</li>
						);
					})}
				</ol>
				<details className="major-companies-method">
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
						.replace('{date}', formatListDate(MAJOR_COMPANIES_REVIEW_DATE, locale))
						.replace('{priceDate}', formatListDate(MAJOR_COMPANIES_PRICE_DATE, locale))}
				</span>
				<span>{copy.footerRight}</span>
			</footer>
		</section>
	);
}
