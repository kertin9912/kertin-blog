import { ArrowLeft } from 'lucide-react';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

export default function NotFoundPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	return (
		<main id="main" className="not-found-page">
			<div className="container not-found-inner">
				<p className="not-found-code" aria-hidden="true">{c.notFound.eyebrow}</p>
				<p className="eyebrow">{c.notFound.eyebrow}</p>
				<h1>{c.notFound.title}</h1>
				<p>{c.notFound.body}</p>
				<a className="button button-outline" href={routePath(locale, 'home')}><ArrowLeft size={16} aria-hidden="true" />{c.notFound.back}</a>
			</div>
		</main>
	);
}
