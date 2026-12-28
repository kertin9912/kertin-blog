import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import GuideMarkdown from '../components/GuideMarkdown';
import ReadingProgress from '../components/ReadingProgress';
import { loadGuideBody } from '../content/bodies';
import { findGuide, type Guide } from '../content/guides';
import { readingLabel } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';
import NotFoundPage from './NotFoundPage';

function useGuideBody(guide: Guide, locale: Locale) {
	const key = `${guide.slug}:${locale}`;
	const [loaded, setLoaded] = useState<{ key: string; content: string | null; failed: boolean }>({
		key,
		content: null,
		failed: false,
	});

	useEffect(() => {
		let active = true;
		setLoaded({ key, content: null, failed: false });
		loadGuideBody(guide.slug, locale)
			.then((content) => {
				if (active) setLoaded({ key, content, failed: false });
			})
			.catch(() => {
				if (active) setLoaded({ key, content: null, failed: true });
			});
		return () => {
			active = false;
		};
	}, [guide.slug, key, locale]);

	return loaded.key === key ? loaded : { key, content: null, failed: false };
}

export function preloadGuide(slug: string, locale: Locale) {
	void loadGuideBody(slug, locale).catch(() => undefined);
}

export default function GuidePage({ locale, slug }: { locale: Locale; slug: string }) {
	const guide = findGuide(slug);
	if (!guide) return <NotFoundPage locale={locale} />;
	return <GuideArticle key={`${guide.slug}:${locale}`} guide={guide} locale={locale} />;
}

function GuideArticle({ guide, locale }: { guide: Guide; locale: Locale }) {
	const c = getCopy(locale);
	const body = useGuideBody(guide, locale);

	return (
		<>
			<ReadingProgress />
			<main id="main" className="article-page guide-page">
				<div className="container">
					<a className="back-link" href={routePath(locale, 'guides')}><ArrowLeft size={16} aria-hidden="true" />{c.guides.back}</a>
					<article>
						<header className="article-header">
							<p className="guide-eyebrow">{c.guides.eyebrow}</p>
							<h1 className="article-title">{guide.title[locale]}</h1>
							<p className="article-summary">{guide.summary[locale]}</p>
							<p className="article-meta">{readingLabel(guide.readingMinutes[locale], locale)}</p>
						</header>

						<div className="article-content">
							{body.content ? (
								<GuideMarkdown locale={locale}>{body.content}</GuideMarkdown>
							) : (
								<p className="article-loading" role={body.failed ? 'alert' : 'status'}>
									{body.failed ? c.article.loadFailed : c.article.loading}
								</p>
							)}
							<p className="article-record">{c.article.record}</p>
						</div>
					</article>
				</div>
			</main>
		</>
	);
}
