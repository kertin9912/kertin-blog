import { describe, expect, it } from 'vitest';
import { archivePosts, archiveYears, essaysInYear, latestArchiveYear, resolveArchiveState, tagHref, yearHref } from '../src/client/lib/archive';

describe('year archive', () => {
	it('offers every year from the earliest post through the current year', () => {
		expect(archiveYears(2026)).toEqual([2026, 2025, 2024, 2023, 2022]);
		expect(latestArchiveYear()).toBe(2026);
	});

	it('defaults to the latest year without filters', () => {
		expect(resolveArchiveState('', 2026)).toEqual({ year: 2026, tag: null });
		expect(resolveArchiveState('?year=2024', 2026)).toEqual({ year: 2024, tag: null });
		expect(resolveArchiveState('?year=1999', 2026)).toEqual({ year: 2026, tag: null });
		expect(resolveArchiveState('?year=hello', 2026)).toEqual({ year: 2026, tag: null });
	});

	it('lets a tag select every year, then combines with a chosen year', () => {
		expect(resolveArchiveState('?tag=ai', 2026)).toEqual({ year: null, tag: 'ai' });
		expect(resolveArchiveState('?tag=investment&year=2024', 2026)).toEqual({ year: 2024, tag: 'investment' });
		expect(resolveArchiveState('?year=all', 2026)).toEqual({ year: null, tag: null });
		expect(resolveArchiveState('?tag=nope', 2026)).toEqual({ year: 2026, tag: null });
		expect(resolveArchiveState('?tag=ai&year=oops', 2026)).toEqual({ year: null, tag: 'ai' });
	});

	it('groups the posts into their published years', () => {
		expect(essaysInYear(2022)).toHaveLength(4);
		expect(essaysInYear(2023)).toHaveLength(1);
		expect(essaysInYear(2024)).toHaveLength(3);
		expect(essaysInYear(2025)).toHaveLength(2);
		expect(essaysInYear(2026)).toHaveLength(5);
	});

	it('filters by topic with and without a year', () => {
		expect(archivePosts(null, null)).toHaveLength(15);
		expect(archivePosts(null, 'investment')).toHaveLength(11);
		expect(archivePosts(null, 'ai')).toHaveLength(4);
		expect(archivePosts(2024, 'investment')).toHaveLength(3);
		expect(archivePosts(2024, 'ai')).toHaveLength(0);
		expect(archivePosts(2026, 'ai')).toHaveLength(4);
	});

	it('builds year and tag links that preserve the other filter', () => {
		expect(yearHref('zh', 2022)).toBe('/?year=2022');
		expect(yearHref('en', 2022)).toBe('/en?year=2022');
		expect(yearHref('zh', null)).toBe('/?year=all');
		expect(yearHref('en', null, 'ai')).toBe('/en?tag=ai');
		expect(yearHref('zh', 2024, 'investment')).toBe('/?year=2024&tag=investment');
		expect(tagHref('en', 'ai')).toBe('/en?tag=ai');
		expect(tagHref('zh', null)).toBe('/?year=all');
	});
});
