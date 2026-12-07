import { analyseIngredients } from './analyser.ts';

export interface Product {
	code: string;
	name: string;
	brand: string;
	quantity: string;
	image: string;
	ingredients: string;
	/** Allergen ids the label declares as ingredients. */
	allergens: string[];
	/** Allergen ids the label declares as possible traces ("may contain"). */
	traces: string[];
	/**
	 * What our own reading of the ingredients found: allergen id to the words
	 * that gave it away, e.g. `{ milk: ['whey', 'lactose'] }`.
	 */
	evidence: Record<string, string[]>;
	/** Allergen ids our reading found that the database had not tagged. */
	untagged: string[];
	/** Open Food Facts category tags, most specific first. Used to find alternatives. */
	categories: string[];
	/** False when the record has no ingredient or allergen information at all. */
	hasAllergenData: boolean;
	/** Unix seconds of the last edit on Open Food Facts, 0 if unknown. */
	updated: number;
}

/** Retail barcodes are EAN-8, UPC-A (12), EAN-13 or GTIN-14. */
export const isBarcode = (value: string) => /^\d{8,14}$/.test(value);

const cleanTags = (tags: unknown): string[] => {
	if (!Array.isArray(tags)) return [];
	const ids = tags
		.filter((t): t is string => typeof t === 'string' && t.length > 0)
		// Tags look like "en:milk". Untranslated ones keep another language prefix.
		.map((t) => t.replace(/^[a-z]{2}:/, '').toLowerCase());
	return [...new Set(ids)];
};

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };

/** Trims a text field. Some records hold HTML entities such as "&amp;". */
const text = (value: unknown) =>
	typeof value === 'string'
		? value
				.replace(/&(amp|quot|apos|lt|gt);/g, (_, name: string) => ENTITIES[name])
				.replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
				.trim()
		: '';

/**
 * Converts a raw Open Food Facts product record into our own shape, and adds
 * anything our own reading of the ingredients finds on top of the database tags.
 */
export function normaliseProduct(code: string, raw: Record<string, unknown>): Product {
	const ingredients = text(raw.ingredients_text_en) || text(raw.ingredients_text);
	const tagged = cleanTags(raw.allergens_tags);
	const taggedTraces = cleanTags(raw.traces_tags);

	const findings = analyseIngredients(ingredients);
	const evidence = Object.fromEntries(findings.map((f) => [f.id, f.terms]));
	const found = findings.filter((f) => !f.trace).map((f) => f.id);
	const foundTraces = findings.filter((f) => f.trace).map((f) => f.id);

	const allergens = [...new Set([...tagged, ...found])];
	// An allergen that is an ingredient is not also listed as a trace.
	const traces = [...new Set([...taggedTraces, ...foundTraces])].filter(
		(t) => !allergens.includes(t)
	);
	const brand = text(raw.brands).split(',')[0]?.trim() ?? '';

	return {
		code,
		name: text(raw.product_name_en) || text(raw.product_name) || text(raw.generic_name),
		brand,
		quantity: text(raw.quantity),
		image: text(raw.image_front_url) || text(raw.image_front_small_url),
		ingredients,
		allergens,
		traces,
		evidence,
		untagged: [...found, ...foundTraces].filter(
			(id) => !tagged.includes(id) && !taggedTraces.includes(id)
		),
		categories: cleanTags(raw.categories_tags).reverse().slice(0, 3),
		hasAllergenData: allergens.length > 0 || traces.length > 0 || ingredients.length > 0,
		updated: typeof raw.last_modified_t === 'number' ? raw.last_modified_t : 0
	};
}

/** "Snickers", or "Product 5000159461122" when the record has no name. */
export const displayName = (p: Pick<Product, 'name' | 'code'>) => p.name || `Product ${p.code}`;
