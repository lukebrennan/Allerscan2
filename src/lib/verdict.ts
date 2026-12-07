import type { Product } from './product.ts';

export type Verdict =
	/** A selected allergen is a declared ingredient. */
	| 'contains'
	/** A selected allergen is declared as a possible trace. */
	| 'may-contain'
	/** The label data exists and none of the selected allergens appear. */
	| 'no-match'
	/** There is no ingredient or allergen data, so nothing can be concluded. */
	| 'unknown'
	/** The person has not chosen any allergens yet. */
	| 'no-profile';

export interface Assessment {
	verdict: Verdict;
	/** Selected allergens declared as ingredients. */
	contains: string[];
	/** Selected allergens declared as possible traces. */
	traces: string[];
}

/**
 * Compares a product with someone's allergens.
 *
 * Missing data never counts as safe: a product with no ingredient or allergen
 * information is `unknown`, and the best possible result is `no-match`.
 */
export function assess(
	product: Pick<Product, 'allergens' | 'traces' | 'hasAllergenData'>,
	selected: string[]
): Assessment {
	const contains = product.allergens.filter((a) => selected.includes(a));
	const traces = product.traces.filter((a) => selected.includes(a) && !contains.includes(a));

	let verdict: Verdict;
	if (selected.length === 0) verdict = 'no-profile';
	else if (contains.length > 0) verdict = 'contains';
	else if (traces.length > 0) verdict = 'may-contain';
	else if (!product.hasAllergenData) verdict = 'unknown';
	else verdict = 'no-match';

	return { verdict, contains, traces };
}
