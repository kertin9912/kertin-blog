import { describe, expect, it } from 'vitest';
import { formatDate, formatListDate, postCountLabel, readingLabel } from '../src/client/lib/format';

describe('localized display formatting', () => {
	it('formats dates in French and Japanese', () => {
		expect(formatDate('2022-01-25', 'fr')).toContain('janvier');
		expect(formatDate('2022-01-25', 'fr')).toContain('2022');
		expect(formatDate('2022-01-25', 'ja')).toBe('2022年1月25日');
	});

	it('uses one complete, equal-weight list date string in every locale', () => {
		expect(formatListDate('2026-12-31', 'en')).toBe('Dec 31 2026');
		expect(formatListDate('2026-01-05', 'en')).toBe('Jan 5 2026');
		expect(formatListDate('2026-12-31', 'fr')).toBe('31 déc. 2026');
		expect(formatListDate('2026-12-31', 'zh')).toBe('2026年12月31日');
		expect(formatListDate('2026-12-31', 'ja')).toBe('2026年12月31日');
	});

	it('localizes reading time and post counts', () => {
		expect(readingLabel(3, 'fr')).toBe('3 min de lecture');
		expect(readingLabel(3, 'ja')).toBe('3 分で読めます');
		expect(postCountLabel(4, 'fr')).toBe('4 articles');
		expect(postCountLabel(1, 'fr')).toBe('1 article');
		expect(postCountLabel(4, 'ja')).toBe('4 記事');
	});
});
