import type { MacroPoint } from '../../shared/macro';

const WIDTH = 640;
const HEIGHT = 140;
const VERTICAL_PADDING = 18;

export default function MacroSparkline({ points, label, gradientId }: { points: MacroPoint[]; label: string; gradientId: string }) {
	if (points.length === 0) return null;
	const values = points.map((point) => point.value);
	const min = Math.min(...values);
	const max = Math.max(...values);
	const range = max - min;
	const xFor = (index: number) => (points.length <= 1 ? WIDTH / 2 : (index / (points.length - 1)) * WIDTH);
	const yFor = (value: number) => (range === 0
		? HEIGHT / 2
		: VERTICAL_PADDING + ((max - value) / range) * (HEIGHT - VERTICAL_PADDING * 2));
	const line = points
		.map((point, index) => `${index === 0 ? 'M' : 'L'}${xFor(index).toFixed(2)} ${yFor(point.value).toFixed(2)}`)
		.join(' ');
	const area = `${line} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`;
	const last = points[points.length - 1]!;
	return (
		<div className="macro-sparkline" role="img" aria-label={label}>
			<svg className="macro-sparkline-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
				<defs>
					<linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor="var(--accent)" stopOpacity=".22" />
						<stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
					</linearGradient>
				</defs>
				<path className="macro-sparkline-area" d={area} fill={`url(#${gradientId})`} />
				<path className="macro-sparkline-line" d={line} />
				<circle className="macro-sparkline-dot" cx={xFor(points.length - 1)} cy={yFor(last.value)} r="4.5" />
			</svg>
		</div>
	);
}
