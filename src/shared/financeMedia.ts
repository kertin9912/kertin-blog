export type FinanceMediaSource = 'gallery' | 'post';

export type FinanceMediaItem = {
	id: string;
	source: FinanceMediaSource;
	url: string;
	fileName: string;
	width: number;
	height: number;
	occurredAt: string;
};

export type FinanceMediaData = {
	items: FinanceMediaItem[];
	total: number;
	fetchedAt: string;
	source: 'Aside';
	stale?: boolean;
};

export function isFinanceMediaSource(value: string): value is FinanceMediaSource {
	return value === 'gallery' || value === 'post';
}
