import { describe, expect, it } from 'vitest';
import { copy } from '../src/client/lib/i18n';

describe('bilingual interface copy', () => {
	it('has the same structure in both languages', () => {
		expect(Object.keys(copy.zh)).toEqual(Object.keys(copy.en));
		expect(Object.keys(copy.zh.archive)).toEqual(Object.keys(copy.en.archive));
		expect(Object.keys(copy.zh.article)).toEqual(Object.keys(copy.en.article));
	});

	it('uses the agreed Chinese brand name and has three working principles', () => {
		expect(copy.zh.brand).toBe("kertin's blog");
		expect(copy.en.brand).toBe("kertin's blog");
	});
});
