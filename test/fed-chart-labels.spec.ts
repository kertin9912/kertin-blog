import { describe, expect, it } from 'vitest';
import { layoutFedChartLabels } from '../src/client/lib/fedChartLabels';

const INDEX_WIDTH = 62;
const SCORE_WIDTH = 40;
const LABEL_HEIGHT = 22;
const INSET = 4;
const SEPARATION = 3;

function overlaps(
	left: { left: number; top: number },
	leftWidth: number,
	right: { left: number; top: number },
	rightWidth: number,
) {
	return left.left < right.left + rightWidth + SEPARATION
		&& right.left < left.left + leftWidth + SEPARATION
		&& left.top < right.top + LABEL_HEIGHT + SEPARATION
		&& right.top < left.top + LABEL_HEIGHT + SEPARATION;
}

describe('Fed chart hover label layout', () => {
	it('keeps both numeric labels inside the plot and apart at every edge and score distance', () => {
		for (const width of [228, 300, 700]) {
			for (const height of [230, 260, 320]) {
				for (const x of [0, 0.01, 0.05, 0.12, 0.25, 0.5, 0.75, 0.88, 0.96, 0.99, 1]) {
					for (const [indexScore, speechScore] of [[73.56, 68], [87.29, 88], [2.91, 5], [50, 50], [100, 100], [0, 0], [99, 1], [1, 99]]) {
						const layout = layoutFedChartLabels({
							x: width * x,
							indexY: height * (1 - indexScore / 100),
							scoreY: height * (1 - speechScore / 100),
							width,
							height,
						});
						expect(layout).not.toBeNull();
						expect(layout!.index.left).toBeGreaterThanOrEqual(INSET);
						expect(layout!.index.top).toBeGreaterThanOrEqual(INSET);
						expect(layout!.index.left + INDEX_WIDTH).toBeLessThanOrEqual(width - INSET);
						expect(layout!.index.top + LABEL_HEIGHT).toBeLessThanOrEqual(height - INSET);
						expect(layout!.score.left).toBeGreaterThanOrEqual(INSET);
						expect(layout!.score.top).toBeGreaterThanOrEqual(INSET);
						expect(layout!.score.left + SCORE_WIDTH).toBeLessThanOrEqual(width - INSET);
						expect(layout!.score.top + LABEL_HEIGHT).toBeLessThanOrEqual(height - INSET);
						expect(overlaps(layout!.index, INDEX_WIDTH, layout!.score, SCORE_WIDTH)).toBe(false);
					}
				}
			}
		}
	});
});
