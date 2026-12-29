import { ArrowUpRight } from 'lucide-react';
import { MACRO_SOURCE_URLS } from '../../shared/macro';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import { formatMacroChange, formatMacroPercent, formatQuarter } from '../lib/macro';
import type { Locale } from '../lib/locale';
import { useGdpNow } from '../lib/useGdpNow';
import MacroSparkline from './MacroSparkline';

export default function GdpNowCard({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const m = c.macro;
	const copy = m.gdpnow;
	const { data, loading, failed, retry } = useGdpNow();
	const quarter = data ? formatQuarter(data.quarter, locale) : '';
	const history = data?.history ?? [];
	const revision = history.length >= 2
		? history[history.length - 1]!.value - history[history.length - 2]!.value
		: null;
	const chartLabel = quarter ? copy.history.replace('{quarter}', quarter) : '';
	const summary = data
		? copy.summary
			.replace('{quarter}', quarter)
			.replace('{value}', formatMacroPercent(data.value, 1))
			.replace('{date}', formatListDate(data.updated, locale))
		: '';

	return (
		<section className="macro-card" aria-labelledby="gdpnow-title" aria-busy={loading && !data}>
			<header className="macro-card-header">
				<p className="macro-eyebrow">{copy.eyebrow}</p>
				<h2 id="gdpnow-title" className="macro-title">{copy.title}</h2>
				<p className="macro-intro">{copy.intro}</p>
			</header>
			<div className="macro-card-body">
				{data ? (
					<>
						<div className="macro-gdpnow">
							<div className="macro-gdpnow-lead">
								<strong className="macro-gdpnow-value">{formatMacroPercent(data.value, 1)}</strong>
								<p className="macro-gdpnow-quarter">{quarter}</p>
								<p className="macro-gdpnow-meta">
									<span>{copy.updated.replace('{date}', formatListDate(data.updated, locale))}</span>
									{revision !== null ? (
										<span>{copy.revision.replace('{change}', formatMacroChange(revision))}</span>
									) : null}
								</p>
							</div>
							<div className="macro-chart-block macro-gdpnow-chart">
								<div className="macro-chart-head">
									<span className="macro-chart-title">{chartLabel}</span>
								</div>
								{history.length > 0 ? (
									<>
										<MacroSparkline points={history} label={summary} gradientId="gdpnow-spark" />
										<div className="macro-chart-dates">
											<span>{formatListDate(history[0]!.date, locale)}</span>
											<span>{formatListDate(history[history.length - 1]!.date, locale)}</span>
										</div>
									</>
								) : (
									<p className="macro-chart-empty">{copy.noData}</p>
								)}
							</div>
						</div>
						<p className="macro-note">{copy.note}</p>
					</>
				) : failed ? (
					<div className="macro-card-status" role="alert">
						<span>{m.error}</span>
						<button type="button" className="macro-retry" onClick={retry}>{m.retry}</button>
					</div>
				) : (
					<p className="macro-card-status" role="status">{m.loading}</p>
				)}
			</div>
			{data?.stale ? <p className="macro-stale" role="status">{m.stale}</p> : null}
			<footer className="macro-card-footer">
				<span>{data?.nextUpdate ? copy.nextUpdate.replace('{date}', formatListDate(data.nextUpdate, locale)) : ''}</span>
				<a className="macro-source" href={MACRO_SOURCE_URLS.gdpnow} target="_blank" rel="noreferrer">
					{m.source}
					<ArrowUpRight size={13} aria-hidden="true" />
				</a>
			</footer>
		</section>
	);
}
