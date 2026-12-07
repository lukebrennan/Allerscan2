/**
 * Finds allergens in a free-text ingredients list.
 *
 * Open Food Facts already tags allergens, but the tags are crowd-sourced and
 * sometimes incomplete. Reading the ingredients ourselves gives a second
 * opinion for database products, and is the only source for a label that
 * someone has photographed or typed in.
 */

/** Words and phrases that reveal each allergen. Matched as whole words, plurals included. */
const TERMS: Record<string, string[]> = {
	gluten: [
		'gluten', 'wheat', 'wheatflour', 'rye', 'barley', 'oat', 'spelt', 'kamut', 'khorasan',
		'semolina', 'durum', 'couscous', 'bulgur', 'farro', 'einkorn', 'triticale', 'malt', 'seitan'
	],
	milk: [
		'milk', 'butter', 'buttermilk', 'butterfat', 'cream', 'cheese', 'whey', 'casein', 'caseinate',
		'lactose', 'yogurt', 'yoghurt', 'ghee', 'milkfat', 'curd', 'lactalbumin', 'lactoglobulin'
	],
	eggs: ['egg', 'albumen', 'albumin', 'ovalbumin', 'lysozyme', 'mayonnaise', 'meringue'],
	peanuts: ['peanut', 'groundnut', 'arachis'],
	nuts: [
		'nut', 'almond', 'hazelnut', 'walnut', 'cashew', 'pecan', 'pistachio', 'macadamia',
		'brazil nut', 'praline', 'marzipan', 'gianduja', 'nougat'
	],
	soybeans: ['soy', 'soya', 'soybean', 'soyabean', 'edamame', 'tofu', 'tempeh', 'miso', 'tamari'],
	fish: [
		'fish', 'anchovy', 'anchovies', 'salmon', 'tuna', 'cod', 'haddock', 'mackerel', 'sardine',
		'trout', 'herring', 'pollock', 'hake', 'bass', 'tilapia'
	],
	crustaceans: [
		'crustacean', 'prawn', 'shrimp', 'crab', 'lobster', 'crayfish', 'langoustine', 'scampi', 'krill'
	],
	molluscs: [
		'mollusc', 'mollusk', 'mussel', 'oyster', 'clam', 'squid', 'calamari', 'octopus', 'scallop',
		'snail', 'cuttlefish', 'whelk', 'cockle'
	],
	'sesame-seeds': ['sesame', 'tahini'],
	celery: ['celery', 'celeriac'],
	mustard: ['mustard'],
	lupin: ['lupin', 'lupine'],
	'sulphur-dioxide-and-sulphites': [
		'sulphite', 'sulfite', 'sulphur dioxide', 'sulfur dioxide', 'metabisulphite', 'metabisulfite',
		'bisulphite', 'bisulfite', 'e220', 'e221', 'e222', 'e223', 'e224', 'e225', 'e226', 'e227', 'e228'
	]
};

/**
 * Phrases that contain an allergen word without containing the allergen.
 * They are removed before matching. Where a phrase holds a different, real
 * allergen ("peanut butter"), only the misleading word is dropped.
 */
const REWRITES: [RegExp, string][] = [
	[/\b(cocoa|cacao|shea|peanut|almond|cashew|hazelnut|nut|apple|sunflower|coconut)[\s-]+butter\b/g, '$1'],
	[/\b(coconut|rice|pea|hemp)[\s-]+(milk|cream|yogurt|yoghurt)\b/g, '$1'],
	[/\b(oat|soy|soya|almond|cashew|hazelnut)[\s-]+(milk|cream|yogurt|yoghurt|drink)\b/g, '$1'],
	[/\bcream of tartar\b/g, ''],
	[/\bbutter ?(bean|nut squash)s?\b/g, ''],
	[/\b(butternut|nutmeg|coconut|chestnut|water chestnut|doughnut|donut|buckwheat)s?\b/g, ''],
	[/\b(pine|tiger|soap|betel)[\s-]+nuts?\b/g, ''],
	[/\bpeanuts?\b/g, 'peanut'],
	[/\b(egg ?plant|eggplants)\b/g, ''],
	[/\b(bass ?wood|sea ?weed)\b/g, ''],
	[/\bmalt(o)?dextrin\b/g, ''],
	[/\b(gluten|wheat|milk|dairy|lactose|egg|nut|peanut|soy|soya)[\s-]+free\b/g, ''],
	[/\bfree from [a-z, ]+/g, '']
];

/** Where a "may contain" style warning starts. Everything after it is a trace warning. */
const TRACE_MARKER =
	/\b(may (also )?contain|may have traces|traces? of|produced in a (factory|facility)|made in a (factory|facility)|packed in an? (environment|factory|facility)|not suitable for)\b/;

export interface Finding {
	/** Allergen id. */
	id: string;
	/** The words on the label that gave it away, e.g. ["whey", "skim milk"]. */
	terms: string[];
	/** True when it appears only in a "may contain" warning. */
	trace: boolean;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const MATCHERS = Object.entries(TERMS).map(([id, terms]) => ({
	id,
	// "nut" must not match inside "peanut", so every term needs a word boundary.
	pattern: new RegExp(`\\b(${terms.map(escape).join('|')})(e?s)?\\b`, 'g')
}));

function findIn(text: string): Map<string, string[]> {
	const found = new Map<string, string[]>();
	for (const { id, pattern } of MATCHERS) {
		const terms = [...new Set([...text.matchAll(pattern)].map((m) => m[1]))];
		if (terms.length > 0) found.set(id, terms);
	}
	return found;
}

export function analyseIngredients(input: string): Finding[] {
	let text = input
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[_*]/g, ' ')
		.replace(/\s+/g, ' ');
	for (const [pattern, replacement] of REWRITES) text = text.replace(pattern, replacement);

	const marker = text.match(TRACE_MARKER);
	const ingredients = marker ? text.slice(0, marker.index) : text;
	const warning = marker ? text.slice(marker.index) : '';

	const contains = findIn(ingredients);
	const traces = findIn(warning);

	const findings: Finding[] = [];
	for (const [id, terms] of contains) findings.push({ id, terms, trace: false });
	for (const [id, terms] of traces) {
		if (!contains.has(id)) findings.push({ id, terms, trace: true });
	}
	return findings;
}
