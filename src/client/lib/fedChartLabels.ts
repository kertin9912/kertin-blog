/**
 * Geometry for the two numeric labels shown on the Fed chart while a reading
 * is active: the index value next to the blue line and the appearance score
 * next to its own dot. Label sizes mirror `.fed-chart-value` in global styles.
 * Placing the labels here keeps them inside the plot at both edges without
 * covering one another.
 */
const LABEL_HEIGHT = 22;
const INDEX_LABEL_WIDTH = 62;
const SCORE_LABEL_WIDTH = 40;
const LABEL_GAP = 10;
const EDGE_INSET = 4;
const LABEL_SEPARATION = 3;

export type FedChartLabelBox = { left: number; top: number };
export type FedChartLabelLayout = { index: FedChartLabelBox; score: FedChartLabelBox };

function clamp(value: number, minimum: number, maximum: number) {
	return Math.min(Math.max(value, minimum), maximum);
}

function place(px: number, py: number, width: number, height: number, labelWidth: number, preferRight: boolean): FedChartLabelBox {
	const maximumLeft = width - EDGE_INSET - labelWidth;
	const canPlaceRight = px + LABEL_GAP <= maximumLeft;
	const canPlaceLeft = px - LABEL_GAP - labelWidth >= EDGE_INSET;
	const left = preferRight
		? canPlaceRight ? px + LABEL_GAP : canPlaceLeft ? px - LABEL_GAP - labelWidth : clamp(px + LABEL_GAP, EDGE_INSET, maximumLeft)
		: canPlaceLeft ? px - LABEL_GAP - labelWidth : canPlaceRight ? px + LABEL_GAP : clamp(px - LABEL_GAP - labelWidth, EDGE_INSET, maximumLeft);
	return {
		left,
		top: clamp(py - LABEL_HEIGHT / 2, EDGE_INSET, height - EDGE_INSET - LABEL_HEIGHT),
	};
}

function overlaps(left: FedChartLabelBox, leftWidth: number, right: FedChartLabelBox, rightWidth: number) {
	return left.left < right.left + rightWidth + LABEL_SEPARATION
		&& right.left < left.left + leftWidth + LABEL_SEPARATION
		&& left.top < right.top + LABEL_HEIGHT + LABEL_SEPARATION
		&& right.top < left.top + LABEL_HEIGHT + LABEL_SEPARATION;
}

function inside(box: FedChartLabelBox, width: number, height: number, labelWidth: number) {
	return box.left >= EDGE_INSET
		&& box.left + labelWidth <= width - EDGE_INSET
		&& box.top >= EDGE_INSET
		&& box.top + LABEL_HEIGHT <= height - EDGE_INSET;
}

export function layoutFedChartLabels(input: {
	x: number;
	indexY: number;
	scoreY: number;
	width: number;
	height: number;
}): FedChartLabelLayout | null {
	const { x, indexY, scoreY, width, height } = input;
	if (width < INDEX_LABEL_WIDTH + EDGE_INSET * 2 || height < LABEL_HEIGHT + EDGE_INSET * 2) return null;
	const index = place(x, indexY, width, height, INDEX_LABEL_WIDTH, true);
	let score = place(x, scoreY, width, height, SCORE_LABEL_WIDTH, false);
	if (!overlaps(index, INDEX_LABEL_WIDTH, score, SCORE_LABEL_WIDTH)) return { index, score };

	// The index label always sits closest to the guide. If the two labels would
	// share the same side at a chart edge, move the appearance label outward
	// from the index label instead of stacking them on top of each other.
	const indexOnLeft = index.left + INDEX_LABEL_WIDTH / 2 < x;
	const scoreOnLeft = score.left + SCORE_LABEL_WIDTH / 2 < x;
	const movedOutward = indexOnLeft === scoreOnLeft
		? { ...score, left: indexOnLeft ? index.left - LABEL_SEPARATION - SCORE_LABEL_WIDTH : index.left + INDEX_LABEL_WIDTH + LABEL_SEPARATION }
		: null;
	if (movedOutward && inside(movedOutward, width, height, SCORE_LABEL_WIDTH) && !overlaps(index, INDEX_LABEL_WIDTH, movedOutward, SCORE_LABEL_WIDTH)) {
		return { index, score: movedOutward };
	}

	const below = index.top + LABEL_HEIGHT + LABEL_SEPARATION;
	const above = index.top - LABEL_HEIGHT - LABEL_SEPARATION;
	if (below <= height - EDGE_INSET - LABEL_HEIGHT) score = { ...score, top: below };
	else if (above >= EDGE_INSET) score = { ...score, top: above };
	return { index, score };
}
