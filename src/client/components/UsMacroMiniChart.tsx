import type { MacroPoint } from '../../shared/macro';
import type { UsMacroChartKind } from '../../shared/usMacro';

const WIDTH = 320;
const HEIGHT = 84;
const PADDING = 6;

export default function UsMacroMiniChart({
	points,
	kind,
	label,
}: {
	points: MacroPoint[];
	kind: UsMacroChartKind;
	label: string;
}) {
	if (points.length === 0) return null;
	const values = points.map((point) => point.value);
	let min = Math.min(...values);
	let max = Math.max(...values);
	if (kind === 'bar') {
		min = Math.min(0, min);
		max = Math.max(0, max);
	}
	const range = max - min;
	const plotHeight = HEIGHT - PADDING * 2;
	const yFor = (value: number) => (range === 0
		? HEIGHT / 2
		: PADDING + ((max - value) / range) * plotHeight);
	const step = WIDTH / Math.max(points.length, 1);
	const xFor = (index: number) => (points.length <= 1 ? WIDTH / 2 : (index / (points.length - 1)) * WIDTH);
	const line = points
		.map((point, index) => `${index === 0 ? 'M' : 'L'}${xFor(index).toFixed(2)} ${yFor(point.value).toFixed(2)}`)
		.join(' ');
	const last = points[points.length - 1]!;
	const lastX = xFor(points.length - 1);
	const zeroY = yFor(0);

	return (
		<div className="us-macro-chart" role="img" aria-label={label}>
			<svg className="us-macro-chart-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
				{kind === 'bar' ? (
					<>
						<line className="us-macro-chart-zero" x1="0" x2={WIDTH} y1={zeroY} y2={zeroY} />
						{points.map((point, index) => {
							const x = index * step + step * 0.22;
							const y = yFor(point.value);
							return (
								<rect
									key={point.date}
									className="us-macro-chart-bar"
									x={x.toFixed(2)}
									y={Math.min(y, zeroY).toFixed(2)}
									width={Math.max(1.4, step * 0.56).toFixed(2)}
									height={Math.max(0.6, Math.abs(zeroY - y)).toFixed(2)}
									opacity={point.value < 0 ? '.45' : '.9'}
								/>
							);
						})}
					</>
				) : (
					<>
						<path
							className="us-macro-chart-area"
							d={`${line} L${lastX.toFixed(2)} ${HEIGHT} L0 ${HEIGHT} Z`}
							fill="var(--accent)"
							opacity=".08"
						/>
						<path className="us-macro-chart-line" d={line} />
						<circle className="us-macro-chart-dot" cx={lastX} cy={yFor(last.value)} r="3" />
					</>
				)}
			</svg>
		</div>
	);
}
