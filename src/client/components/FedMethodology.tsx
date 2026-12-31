import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

export default function FedMethodology({ locale }: { locale: Locale }) {
	const c = getCopy(locale).fedSentiment;
	return (
		<section className="fed-method-section" aria-labelledby="fed-method-title">
			<div className="fed-method-heading">
				<h2 id="fed-method-title">{c.methodTitle}</h2>
				<p>{c.methodIntro}</p>
			</div>
			<div className="fed-method-grid">
				{c.methodCards.map((card) => (
					<article className="fed-method-card" key={card.eyebrow}>
						<span className="fed-method-eyebrow">{card.eyebrow}</span>
						<h3>{card.title}</h3>
						<p>{card.body}</p>
					</article>
				))}
			</div>
		</section>
	);
}
