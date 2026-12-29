import { useState } from 'react';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { useFinanceMedia } from '../lib/useFinanceMedia';

const INITIAL_VISIBLE = 24;
const PAGE_SIZE = 24;

export default function FinanceMediaGallery({ locale }: { locale: Locale }) {
	const copy = getCopy(locale).charts;
	const { data, loading, failed, retry } = useFinanceMedia();
	const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
	const items = data?.items ?? [];
	const visible = items.slice(0, visibleCount);
	const remaining = items.length - visible.length;

	return (
		<section className="finance-media-section" aria-labelledby="finance-media-title" aria-busy={loading && !data}>
			<div className="charts-section-heading">
				<h2 id="finance-media-title">{copy.asideTitle}</h2>
				<p>
					{copy.asideIntro}
					{data ? <span className="finance-media-count"> · {copy.mediaCount.replace('{count}', String(data.total))}</span> : null}
				</p>
			</div>
			{data ? (
				<>
					{data.stale ? <p className="finance-media-stale" role="status">{copy.mediaStale}</p> : null}
					{failed ? (
						<p className="finance-media-stale" role="alert">
							{copy.mediaError}{' '}
							<button type="button" className="finance-media-inline-retry" onClick={retry}>{copy.mediaRetry}</button>
						</p>
					) : null}
					{items.length > 0 ? (
						<>
							<div className="finance-media-gallery">
								{visible.map((item) => {
									const date = formatListDate(item.occurredAt.slice(0, 10), locale);
									return (
										<a
											key={`${item.source}:${item.id}`}
											className="finance-media-item"
											href={item.url}
											target="_blank"
											rel="noreferrer"
											aria-label={copy.mediaOpen.replace('{date}', date)}
										>
											<img
												src={item.url}
												alt={copy.mediaAlt.replace('{date}', date)}
												width={item.width}
												height={item.height}
												loading="lazy"
												decoding="async"
											/>
										</a>
									);
								})}
							</div>
							{remaining > 0 ? (
								<div className="finance-media-more">
									<button type="button" className="finance-media-more-button" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
										{copy.mediaShowMore.replace('{remaining}', String(remaining))}
									</button>
								</div>
							) : null}
						</>
					) : (
						<p className="finance-media-status" role="status">{copy.mediaEmpty}</p>
					)}
				</>
			) : failed ? (
				<div className="finance-media-status" role="alert">
					<span>{copy.mediaError}</span>
					<button type="button" className="finance-media-retry" onClick={retry}>{copy.mediaRetry}</button>
				</div>
			) : (
				<p className="finance-media-status" role="status">{copy.mediaLoading}</p>
			)}
		</section>
	);
}
