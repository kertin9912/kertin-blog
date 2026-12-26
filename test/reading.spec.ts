import { describe, expect, it } from 'vitest';
import { readingMinutes } from '../src/client/lib/reading';

describe('reading time', () => {
	it('estimates Chinese by characters and English by words', () => {
		expect(readingMinutes('字'.repeat(400))).toBe(1);
		expect(readingMinutes('字'.repeat(401))).toBe(2);
		expect(readingMinutes('word '.repeat(220))).toBe(1);
		expect(readingMinutes('word '.repeat(221))).toBe(2);
	});

	it('ignores image markdown and raw markup', () => {
		expect(readingMinutes('![caption](/chart.png)\n\n<div>word</div>')).toBe(1);
	});
});
