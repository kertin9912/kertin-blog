import { describe, expect, it } from 'vitest';
import { archiveYears, essaysInYear, latestArchiveYear, selectedArchiveYear, yearHref } from '../src/client/lib/archive';

describe('year archive', () => {
	it('offers every year from the earliest post through the current year', () => {
		expect(archiveYears(2026)).toEqual([2026, 2025, 2024, 2023, 2022]);
		expect(archiveYears(2022)).toEqual([2026, 2025, 2024, 2023, 2022]);
	});

	it('defaults to the latest year that has posts, not the current empty year', () => {
		expect(latestArchiveYear()).toBe(2026);
		expect(selectedArchiveYear('', 2026)).toBe(2026);
		expect(selectedArchiveYear('?year=2024', 2026)).toBe(2024);
		expect(selectedArchiveYear('?year=1999', 2026)).toBe(2026);
		expect(selectedArchiveYear('?year=hello', 2026)).toBe(2026);
	});

	it('groups the posts into their published years', () => {
		expect(essaysInYear(2022)).toHaveLength(4);
		expect(essaysInYear(2023)).toHaveLength(1);
		expect(essaysInYear(2024)).toHaveLength(3);
		expect(essaysInYear(2025)).toHaveLength(2);
		expect(essaysInYear(2026)).toHaveLength(5);
	});

	it('builds language-aware year links', () => {
		expect(yearHref('zh', 2022)).toBe('/?year=2022');
		expect(yearHref('en', 2022)).toBe('/en?year=2022');
	});
});
