import { describe, expect, it } from 'vitest';
import { assess } from '../src/lib/verdict.ts';
import { isBarcode, normaliseProduct } from '../src/lib/product.ts';

const snickers = {
	allergens: ['eggs', 'milk', 'peanuts', 'soybeans'],
	traces: ['nuts'],
	hasAllergenData: true
};

describe('assess', () => {
	it('flags a declared ingredient', () => {
		const result = assess(snickers, ['peanuts', 'fish']);
		expect(result.verdict).toBe('contains');
		expect(result.contains).toEqual(['peanuts']);
	});

	it('flags a trace when no ingredient matches', () => {
		const result = assess(snickers, ['nuts']);
		expect(result.verdict).toBe('may-contain');
		expect(result.traces).toEqual(['nuts']);
	});

	it('reports both ingredient and trace matches, with contains winning', () => {
		const result = assess(snickers, ['milk', 'nuts']);
		expect(result.verdict).toBe('contains');
		expect(result.contains).toEqual(['milk']);
		expect(result.traces).toEqual(['nuts']);
	});

	it('gives no-match only when label data exists', () => {
		expect(assess(snickers, ['fish']).verdict).toBe('no-match');
	});

	it('never treats missing data as a pass', () => {
		const empty = { allergens: [], traces: [], hasAllergenData: false };
		expect(assess(empty, ['fish']).verdict).toBe('unknown');
	});

	it('asks for a profile when nothing is selected', () => {
		expect(assess(snickers, []).verdict).toBe('no-profile');
	});
});

describe('normaliseProduct', () => {
	it('strips tag prefixes and drops traces already listed as ingredients', () => {
		const p = normaliseProduct('123456789012', {
			product_name: ' Oat Bar ',
			brands: 'Acme, Acme Foods',
			allergens_tags: ['en:gluten', 'en:milk'],
			traces_tags: ['en:milk', 'en:nuts'],
			ingredients_text: 'Oats, milk'
		});
		expect(p.name).toBe('Oat Bar');
		expect(p.brand).toBe('Acme');
		expect(p.allergens).toEqual(['gluten', 'milk']);
		expect(p.traces).toEqual(['nuts']);
		expect(p.hasAllergenData).toBe(true);
	});

	it('adds allergens it finds in the ingredients that the database missed', () => {
		const p = normaliseProduct('123456789012', {
			product_name: 'Fudge &amp; Nut Bar',
			allergens_tags: ['en:milk'],
			ingredients_text_en: 'Sugar, butter, whey powder, hazelnuts. May contain sesame.'
		});
		expect(p.name).toBe('Fudge & Nut Bar');
		expect(p.allergens).toEqual(['milk', 'nuts']);
		expect(p.traces).toEqual(['sesame-seeds']);
		expect(p.untagged).toEqual(['nuts', 'sesame-seeds']);
		expect(p.evidence.milk).toEqual(['butter', 'whey']);
	});

	it('marks a bare record as having no allergen data', () => {
		const p = normaliseProduct('12345678', { product_name: 'Mystery' });
		expect(p.hasAllergenData).toBe(false);
	});
});

describe('isBarcode', () => {
	it('accepts 8 to 14 digits only', () => {
		expect(isBarcode('5000159461122')).toBe(true);
		expect(isBarcode('12345678')).toBe(true);
		expect(isBarcode('1234567')).toBe(false);
		expect(isBarcode('50001594611220000')).toBe(false);
		expect(isBarcode('50001594abc22')).toBe(false);
	});
});
