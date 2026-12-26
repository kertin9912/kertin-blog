import { describe, expect, it } from 'vitest';
import { copy } from '../src/client/lib/i18n';

describe('bilingual interface copy', () => {
	it('has the same structure in both languages', () => {
		expect(Object.keys(copy.zh)).toEqual(Object.keys(copy.en));
		expect(Object.keys(copy.zh.nav)).toEqual(Object.keys(copy.en.nav));
		expect(Object.keys(copy.zh.hero)).toEqual(Object.keys(copy.en.hero));
		expect(Object.keys(copy.zh.about)).toEqual(Object.keys(copy.en.about));
	});

	it('uses the agreed Chinese brand name and has three working principles', () => {
		expect(copy.zh.brand).toBe('Kertin的投资札记');
		expect(copy.en.brand).toBe('Kertin’s Investment Notes');
		expect(copy.zh.about.principles).toHaveLength(3);
		expect(copy.en.about.principles).toHaveLength(3);
	});
});
