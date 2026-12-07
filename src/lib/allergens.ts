/** The 14 major allergens that UK and EU food law requires on a label. */
export interface Allergen {
	/** Matches the Open Food Facts tag without its `en:` prefix. */
	id: string;
	label: string;
	hint: string;
}

export const ALLERGENS: Allergen[] = [
	{ id: 'gluten', label: 'Gluten', hint: 'Wheat, rye, barley, oats' },
	{ id: 'milk', label: 'Milk', hint: 'Dairy, lactose, whey, casein' },
	{ id: 'eggs', label: 'Eggs', hint: 'Whole egg, albumen' },
	{ id: 'peanuts', label: 'Peanuts', hint: 'Groundnuts' },
	{ id: 'nuts', label: 'Tree nuts', hint: 'Almonds, hazelnuts, cashews, walnuts' },
	{ id: 'soybeans', label: 'Soya', hint: 'Soybeans, soy lecithin' },
	{ id: 'fish', label: 'Fish', hint: 'All fish species' },
	{ id: 'crustaceans', label: 'Crustaceans', hint: 'Prawns, crab, lobster' },
	{ id: 'molluscs', label: 'Molluscs', hint: 'Mussels, oysters, squid' },
	{ id: 'sesame-seeds', label: 'Sesame', hint: 'Sesame seeds, tahini' },
	{ id: 'celery', label: 'Celery', hint: 'Celery and celeriac' },
	{ id: 'mustard', label: 'Mustard', hint: 'Seeds, powder, oil' },
	{ id: 'lupin', label: 'Lupin', hint: 'Lupin flour and seeds' },
	{
		id: 'sulphur-dioxide-and-sulphites',
		label: 'Sulphites',
		hint: 'Sulphur dioxide, E220 to E228'
	}
];

const BY_ID = new Map(ALLERGENS.map((a) => [a.id, a]));

export const isAllergenId = (id: string) => BY_ID.has(id);

/** Human label for an allergen id, including ones outside the main 14. */
export function allergenLabel(id: string): string {
	const known = BY_ID.get(id);
	if (known) return known.label;
	const words = id.replace(/-/g, ' ');
	return words.charAt(0).toUpperCase() + words.slice(1);
}

/** "eggs, milk and peanuts" */
export function listLabels(ids: string[]): string {
	const labels = ids.map((id) => allergenLabel(id).toLowerCase());
	if (labels.length <= 1) return labels.join('');
	return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
}
