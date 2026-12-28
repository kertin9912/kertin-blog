import type { EssayGalleryImage } from '../content/catalog';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

export default function ArticleGallery({ images, locale, title }: { images: EssayGalleryImage[]; locale: Locale; title: string }) {
	if (images.length === 0) return null;
	const c = getCopy(locale);
	return (
		<div className={`article-gallery${images.length === 1 ? ' article-gallery-single' : ''}`} aria-label={c.article.gallery}>
			{images.map((image, index) => (
				<a
					key={`${image.url}-${index}`}
					className="gallery-link"
					href={image.url}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={`${c.article.viewImage} ${index + 1}: ${image.alt[locale] || title}`}
				>
					<img src={image.url} alt={image.alt[locale]} loading={index === 0 ? 'eager' : 'lazy'} decoding="async" />
				</a>
			))}
		</div>
	);
}
