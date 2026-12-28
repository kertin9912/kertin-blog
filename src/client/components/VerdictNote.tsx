import type { EssayVerdict } from '../content/catalog';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

export default function VerdictNote({ locale, verdict, className = '' }: { locale: Locale; verdict: EssayVerdict; className?: string }) {
	const c = getCopy(locale);
	return (
		<p className={`verdict-note verdict-${verdict}${className ? ` ${className}` : ''}`}>
			<span className="verdict-dot" aria-hidden="true" />
			{c.article.verdict[verdict]}
		</p>
	);
}
