import { describe, expect, it } from 'vitest';
import { analyseIngredients } from '../src/lib/analyser.ts';

const ids = (text: string, trace = false) =>
	analyseIngredients(text)
		.filter((f) => f.trace === trace)
		.map((f) => f.id)
		.sort();

describe('analyseIngredients', () => {
	it('finds allergens named outright', () => {
		expect(ids('Wheat flour, sugar, eggs, milk, salt')).toEqual(['eggs', 'gluten', 'milk']);
	});

	it('finds allergens hidden behind ingredient names', () => {
		expect(ids('Whey powder, sodium caseinate, semolina, tahini, albumen')).toEqual([
			'eggs',
			'gluten',
			'milk',
			'sesame-seeds'
		]);
	});

	it('reports the words that gave each allergen away', () => {
		const milk = analyseIngredients('Skimmed milk powder, whey, lactose').find((f) => f.id === 'milk');
		expect(milk?.terms).toEqual(['milk', 'whey', 'lactose']);
	});

	it('reads a real chocolate bar label', () => {
		const label =
			'Milk Chocolate (sugar, cocoa butter, chocolate, skim milk, lactose, milkfat, soy lecithin), peanuts, corn syrup, palm oil, salt, egg whites.';
		expect(ids(label)).toEqual(['eggs', 'milk', 'peanuts', 'soybeans']);
	});

	it('does not mistake look-alike ingredients for allergens', () => {
		const label =
			'Cocoa butter, coconut milk, nutmeg, butternut squash, buckwheat flour, water chestnuts, cream of tartar, maltodextrin, eggplant, shea butter';
		expect(analyseIngredients(label)).toEqual([]);
	});

	it('keeps the real allergen in a compound ingredient', () => {
		expect(ids('Peanut butter, almond milk, oat drink, soya yogurt')).toEqual([
			'gluten',
			'nuts',
			'peanuts',
			'soybeans'
		]);
	});

	it('does not count peanuts as tree nuts', () => {
		expect(ids('Roasted peanuts, salt')).toEqual(['peanuts']);
	});

	it('ignores "free from" claims', () => {
		expect(analyseIngredients('Gluten free oat flour blend, dairy-free. Free from egg and soya')).toEqual(
			[{ id: 'gluten', terms: ['oat'], trace: false }]
		);
	});

	it('separates "may contain" warnings from ingredients', () => {
		const label = 'Cocoa mass, sugar, vanilla. May contain nuts, milk.';
		expect(ids(label)).toEqual([]);
		expect(ids(label, true)).toEqual(['milk', 'nuts']);
	});

	it('does not repeat an ingredient as a trace', () => {
		const label = 'Sugar, milk powder. May contain traces of milk and hazelnuts.';
		expect(ids(label)).toEqual(['milk']);
		expect(ids(label, true)).toEqual(['nuts']);
	});

	it('handles plurals, accents, case and label emphasis', () => {
		expect(ids('ANCHOVIES, _Mustard_ seeds, **CELERY**, crème fraîche (cream), sulphites')).toEqual([
			'celery',
			'fish',
			'milk',
			'mustard',
			'sulphur-dioxide-and-sulphites'
		]);
	});

	it('returns nothing for empty text', () => {
		expect(analyseIngredients('')).toEqual([]);
	});
});
