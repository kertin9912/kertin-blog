import { describe, expect, it } from 'vitest';
import { formatDate, postCountLabel, readingLabel } from '../src/client/lib/format';

describe('localized display formatting', () => {
	it('formats dates in French and Japanese', () => {
		expect(formatDate('2022-01-25', 'fr')).toContain('janvier');
		expect(formatDate('2022-01-25', 'fr')).toContain('2022');
		expect(formatDate('2022-01-25', 'ja')).toBe('2022年1月25日');
	});

	it('localizes reading time and post counts', () => {
		expect(readingLabel(3, 'fr')).toBe('3 min de lecture');
		expect(readingLabel(3, 'ja')).toBe('3 分で読めます');
		expect(postCountLabel(4, 'fr')).toBe('4 articles');
		expect(postCountLabel(1, 'fr')).toBe('1 article');
		expect(postCountLabel(4, 'ja')).toBe('4 記事');
	});
});
