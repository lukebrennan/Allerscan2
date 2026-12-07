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

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** Converts a raw Open Food Facts product record into our own shape. */
export function normaliseProduct(code: string, raw: Record<string, unknown>): Product {
	const allergens = cleanTags(raw.allergens_tags);
	// An allergen that is an ingredient is not also listed as a trace.
	const traces = cleanTags(raw.traces_tags).filter((t) => !allergens.includes(t));
	const ingredients = text(raw.ingredients_text_en) || text(raw.ingredients_text);
	const brand = text(raw.brands).split(',')[0]?.trim() ?? '';

	return {
		code,
		name: text(raw.product_name_en) || text(raw.product_name) || text(raw.generic_name),
		brand,
		quantity: text(raw.quantity),
		image: text(raw.image_front_url),
		ingredients,
		allergens,
		traces,
		hasAllergenData: allergens.length > 0 || traces.length > 0 || ingredients.length > 0,
		updated: typeof raw.last_modified_t === 'number' ? raw.last_modified_t : 0
	};
}

/** "Snickers", or "Product 5000159461122" when the record has no name. */
export const displayName = (p: Pick<Product, 'name' | 'code'>) => p.name || `Product ${p.code}`;
