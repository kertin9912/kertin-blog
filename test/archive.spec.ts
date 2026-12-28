import { describe, expect, it } from 'vitest';
import { ARCHIVE_PAGE_SIZE, archivePosts, archiveYears, essaysInYear, latestArchiveYear, nextArchiveCount, resolveArchiveState, tagHref, yearHref } from '../src/client/lib/archive';

describe('year archive', () => {
	it('offers every year from the earliest post through the current year', () => {
		expect(archiveYears(2026)).toEqual([2026, 2025, 2024, 2023, 2022]);
		expect(latestArchiveYear()).toBe(2026);
	});

	it('defaults to 2026 and newest-first order without filters', () => {
		expect(resolveArchiveState('', 2026)).toEqual({ year: 2026, tag: null, sort: 'desc' });
		expect(resolveArchiveState('?year=2024', 2026)).toEqual({ year: 2024, tag: null, sort: 'desc' });
		expect(resolveArchiveState('?year=1999', 2026)).toEqual({ year: 2026, tag: null, sort: 'desc' });
		expect(resolveArchiveState('?year=hello', 2026)).toEqual({ year: 2026, tag: null, sort: 'desc' });
	});

	it('lets a tag select every year, then combines with a chosen year', () => {
		expect(resolveArchiveState('?tag=ai', 2026)).toEqual({ year: null, tag: 'ai', sort: 'desc' });
		expect(resolveArchiveState('?tag=trump', 2026)).toEqual({ year: null, tag: 'trump', sort: 'desc' });
		expect(resolveArchiveState('?tag=investment&year=2024', 2026)).toEqual({ year: 2024, tag: 'investment', sort: 'desc' });
		expect(resolveArchiveState('?year=all', 2026)).toEqual({ year: null, tag: null, sort: 'desc' });
		expect(resolveArchiveState('?tag=nope', 2026)).toEqual({ year: 2026, tag: null, sort: 'desc' });
		expect(resolveArchiveState('?tag=ai&year=oops', 2026)).toEqual({ year: null, tag: 'ai', sort: 'desc' });
	});

	it('reads the sort direction and keeps it across filters', () => {
		expect(resolveArchiveState('?sort=desc', 2026)).toEqual({ year: 2026, tag: null, sort: 'desc' });
		expect(resolveArchiveState('?tag=investment&year=2024&sort=desc', 2026)).toEqual({ year: 2024, tag: 'investment', sort: 'desc' });
		expect(resolveArchiveState('?year=all&sort=desc', 2026)).toEqual({ year: null, tag: null, sort: 'desc' });
		expect(resolveArchiveState('?sort=asc', 2026)).toEqual({ year: 2026, tag: null, sort: 'asc' });
		expect(resolveArchiveState('?year=2026&sort=sideways', 2026)).toEqual({ year: 2026, tag: null, sort: 'desc' });
	});

	it('groups the posts into their published years', () => {
		expect(essaysInYear(2022)).toHaveLength(6);
		expect(essaysInYear(2023)).toHaveLength(4);
		expect(essaysInYear(2024)).toHaveLength(3);
		expect(essaysInYear(2025)).toHaveLength(2);
		expect(essaysInYear(2026)).toHaveLength(17);
	});

	it('filters by topic with and without a year', () => {
		expect(archivePosts(null, null)).toHaveLength(32);
		expect(archivePosts(null, 'investment')).toHaveLength(28);
		expect(archivePosts(null, 'ai')).toHaveLength(1);
		expect(archivePosts(null, 'trump')).toHaveLength(1);
		expect(archivePosts(null, 'valuation')).toHaveLength(1);
		expect(archivePosts(null, 'oil')).toHaveLength(1);
		expect(archivePosts(2024, 'investment')).toHaveLength(3);
		expect(archivePosts(2024, 'ai')).toHaveLength(0);
		expect(archivePosts(2026, 'ai')).toHaveLength(1);
	});

	it('sorts by date ascending or descending after filtering', () => {
		const ascending = archivePosts(null, null, 'asc');
		expect(ascending[0]?.slug).toBe('before-the-storm');
		expect(ascending.at(-1)?.slug).toBe('nasdaq-2026-recap');

		const descending = archivePosts(null, null, 'desc');
		expect(descending[0]?.slug).toBe('nasdaq-2026-recap');
		expect(descending.at(-1)?.slug).toBe('before-the-storm');
		expect(descending.map((essay) => essay.slug)).toEqual([...ascending].reverse().map((essay) => essay.slug));

		const ascending2026 = archivePosts(2026, null, 'asc').map((essay) => essay.date);
		const descending2026 = archivePosts(2026, null, 'desc').map((essay) => essay.date);
		expect(ascending2026).toEqual([...ascending2026].sort());
		expect(descending2026).toEqual([...ascending2026].reverse());

		expect(archivePosts(null, 'investment', 'desc')[0]?.slug).toBe('nasdaq-2026-recap');
		expect(archivePosts(2023, null, 'asc').map((essay) => essay.slug)).toEqual(['market-is-still-in-lalaland', 'equity-valuation', 'when-will-the-us-enter-a-recession', '2023-market-review']);
	});

	it('builds year and tag links that preserve the other filters', () => {
		expect(yearHref('en', 2022)).toBe('/?year=2022');
		expect(yearHref('zh', 2022)).toBe('/zh?year=2022');
		expect(yearHref('fr', 2022)).toBe('/fr?year=2022');
		expect(yearHref('ja', 2022)).toBe('/ja?year=2022');
		expect(yearHref('en', null)).toBe('/?year=all');
		expect(yearHref('zh', null, 'ai')).toBe('/zh?tag=ai');
		expect(yearHref('en', 2024, 'investment')).toBe('/?year=2024&tag=investment');
		expect(yearHref('en', 2024, 'investment', 'desc')).toBe('/?year=2024&tag=investment');
		expect(yearHref('zh', null, 'ai', 'desc')).toBe('/zh?tag=ai');
		expect(yearHref('fr', null, 'ai', 'desc')).toBe('/fr?tag=ai');
		expect(yearHref('en', 2024, 'investment', 'asc')).toBe('/?year=2024&tag=investment&sort=asc');
		expect(tagHref('zh', 'ai')).toBe('/zh?tag=ai');
		expect(tagHref('ja', 'ai')).toBe('/ja?tag=ai');
		expect(tagHref('en', 'ai', 'desc')).toBe('/?tag=ai');
		expect(tagHref('en', null, 'desc')).toBe('/?year=all');
		expect(tagHref('en', 'ai', 'asc')).toBe('/?tag=ai&sort=asc');
	});

	it('advances the archive ten posts at a time and never past the end', () => {
		expect(ARCHIVE_PAGE_SIZE).toBe(10);
		expect(nextArchiveCount(10, 18)).toBe(18);
		expect(nextArchiveCount(10, 27)).toBe(20);
		expect(nextArchiveCount(20, 27)).toBe(27);
		expect(nextArchiveCount(27, 27)).toBe(27);
	});
});
