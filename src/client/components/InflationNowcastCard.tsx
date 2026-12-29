import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import {
	INFLATION_MODES,
	MACRO_SOURCE_URLS,
	type InflationMeasure,
	type InflationMode,
} from '../../shared/macro';
import { formatListDate, formatMonthDay } from '../lib/format';
import { getCopy } from '../lib/i18n';
import { formatMacroPercent, formatNowcastTarget, inflationMeasureLabel } from '../lib/macro';
import type { Locale } from '../lib/locale';
import { useInflationNowcast } from '../lib/useInflationNowcast';
import MacroSparkline from './MacroSparkline';

export default function InflationNowcastCard({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const m = c.macro;
	const copy = m.inflation;
	const [mode, setMode] = useState<InflationMode>('year');
	const [measure, setMeasure] = useState<InflationMeasure>('Core PCE');
	const { data, loading, failed, retry } = useInflationNowcast(mode);
	const selected = data?.metrics.find((metric) => metric.measure === measure) ?? null;
	const history = selected?.history ?? [];
	const target = data ? formatNowcastTarget(data.target, data.mode, locale) : '';
	const chartLabel = selected && data
		? copy.history
			.replace('{measure}', inflationMeasureLabel(selected.measure, locale))
			.replace('{period}', target)
		: '';
	const values = data
		? data.metrics
			.map((metric) => `${inflationMeasureLabel(metric.measure, locale)} ${formatMacroPercent(metric.latest?.value)}`)
			.join(' · ')
		: '';
	const chartSummary = data
		? copy.summary
			.replace('{period}', target)
			.replace('{mode}', copy.modes[data.mode])
			.replace('{values}', values)
		: '';

	return (
		<section className="macro-card" aria-labelledby="inflation-nowcast-title" aria-busy={loading && !data}>
			<header className="macro-card-header">
				<p className="macro-eyebrow">{copy.eyebrow}</p>
				<h2 id="inflation-nowcast-title" className="macro-title">{copy.title}</h2>
				<p className="macro-intro">{copy.intro}</p>
			</header>
			<div className="macro-card-body">
				<div className="macro-controls">
					{data ? <span className="macro-target">{copy.target.replace('{period}', target)}</span> : <span />}
					<div className="macro-mode" role="group" aria-label={copy.modeLabel}>
						{INFLATION_MODES.map((value) => (
							<button
								key={value}
								type="button"
								className="macro-mode-button"
								aria-pressed={mode === value}
								aria-label={copy.modes[value]}
								onClick={() => setMode(value)}
							>
								{copy.modeShort[value]}
							</button>
						))}
					</div>
				</div>

				{data ? (
					<>
						<div className="macro-metrics" role="group" aria-label={copy.measuresLabel}>
							{data.metrics.map((metric) => {
								const label = inflationMeasureLabel(metric.measure, locale);
								const observed = metric.latest;
								const actual = metric.actual
									? copy.actual.replace('{value}', formatMacroPercent(metric.actual.value))
									: '';
								return (
									<button
										key={metric.measure}
										type="button"
										className="macro-metric"
										aria-pressed={measure === metric.measure}
										onClick={() => setMeasure(metric.measure)}
									>
										<span className="macro-metric-label">{label}</span>
										<strong className="macro-metric-value">{formatMacroPercent(observed?.value, 2)}</strong>
										<span className="macro-metric-meta">
											{observed ? formatMonthDay(observed.date, locale) : copy.noData}
											{actual ? ` · ${actual}` : ''}
										</span>
									</button>
								);
							})}
						</div>
						<div className="macro-chart-block">
							<div className="macro-chart-head">
								<span className="macro-chart-title">{chartLabel}</span>
							</div>
							{history.length > 0 ? (
								<>
									<MacroSparkline points={history} label={chartSummary} gradientId="inflation-spark" />
									<div className="macro-chart-dates">
										<span>{formatMonthDay(history[0]!.date, locale)}</span>
										<span>{formatMonthDay(history.at(-1)!.date, locale)}</span>
									</div>
								</>
							) : (
								<p className="macro-chart-empty">{copy.noData}</p>
							)}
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
				<span>{data ? copy.sourceDate.replace('{date}', formatListDate(data.updated, locale)) : ''}</span>
				<a className="macro-source" href={MACRO_SOURCE_URLS.inflation} target="_blank" rel="noreferrer">
					{m.source}
					<ArrowUpRight size={13} aria-hidden="true" />
				</a>
			</footer>
		</section>
	);
}
