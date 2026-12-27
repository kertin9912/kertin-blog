type HastNode = {
	type: string;
	value?: string;
	tagName?: string;
	properties?: Record<string, unknown>;
	children?: HastNode[];
};

// Matches $CRWV, $MU, $SNDK and dotted symbols such as $BRK.B.
// The prefix guard prevents matching inside words; the lookahead rejects elongated tokens.
const STOCK_SYMBOL_PATTERN = /(^|[^A-Za-z0-9_$])(\$[A-Z][A-Z0-9]{0,9}(?:[.-][A-Z0-9]{1,5})?)(?![A-Za-z0-9_.-])/gu;
const PROTECTED_TAGS = new Set(['a', 'code', 'pre']);

function splitStockSymbols(value: string): HastNode[] | null {
	const matches = [...value.matchAll(STOCK_SYMBOL_PATTERN)];
	if (matches.length === 0) return null;

	const nodes: HastNode[] = [];
	let cursor = 0;
	for (const match of matches) {
		const prefix = match[1];
		const symbol = match[2];
		const matchStart = match.index;
		const symbolStart = matchStart + prefix.length;
		if (symbolStart > cursor) nodes.push({ type: 'text', value: value.slice(cursor, symbolStart) });
		nodes.push({
			type: 'element',
			tagName: 'span',
			properties: { className: ['stock-symbol'] },
			children: [{ type: 'text', value: symbol }],
		});
		cursor = matchStart + match[0].length;
	}
	if (cursor < value.length) nodes.push({ type: 'text', value: value.slice(cursor) });
	return nodes;
}

function transformNode(node: HastNode): void {
	if (!node.children || (node.tagName && PROTECTED_TAGS.has(node.tagName))) return;
	const children: HastNode[] = [];
	for (const child of node.children) {
		if (child.type === 'text' && typeof child.value === 'string') {
			children.push(...(splitStockSymbols(child.value) ?? [child]));
			continue;
		}
		transformNode(child);
		children.push(child);
	}
	node.children = children;
}

/** Rehype plugin adapted from Aside's stock-symbol renderer. */
export function rehypeStockSymbols() {
	return (tree: HastNode) => transformNode(tree);
}
