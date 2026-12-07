import { env } from 'cloudflare:workers';
import { analyseIngredients } from '#lib/analyser.ts';
import { displayName, isBarcode, normaliseProduct, type Product } from '#lib/product.ts';
import { assess } from '#lib/verdict.ts';
import { OFF_FIELDS, OFF_HEADERS, offApi } from './products.ts';

/** The little that a list of products needs to show. */
export interface ProductSummary {
	code: string;
	name: string;
	brand: string;
	image: string;
}

const summarise = (p: Product): ProductSummary => ({
	code: p.code,
	name: displayName(p),
	brand: p.brand,
	image: p.image
});

/**
 * Fetches JSON through the Workers edge cache. Open Food Facts limits search
 * requests, and both searches below give the same answer to everyone.
 */
async function cachedJson<T>(url: string, maxAge: number, fetcher: typeof fetch): Promise<T | null> {
	const cache = (globalThis.caches as (CacheStorage & { default?: Cache }) | undefined)?.default;
	try {
		const hit = await cache?.match(url);
		if (hit) return (await hit.json()) as T;
	} catch {
		// Fall through to the network.
	}

	// Open Food Facts search is sometimes briefly unavailable, so try twice.
	let response: Response | undefined;
	for (let attempt = 0; attempt < 2 && !response?.ok; attempt++) {
		try {
			response = await fetcher(url, { headers: OFF_HEADERS, signal: AbortSignal.timeout(8000) });
		} catch {
			response = undefined;
		}
	}
	if (!response?.ok) return null;

	const body = await response.text();
	try {
		await cache?.put(
			url,
			new Response(body, {
				headers: { 'content-type': 'application/json', 'cache-control': `max-age=${maxAge}` }
			})
		);
	} catch {
		// Caching is best effort.
	}
	try {
		return JSON.parse(body) as T;
	} catch {
		return null;
	}
}

interface SearchResponse {
	products?: Record<string, unknown>[];
}

const toProducts = (body: SearchResponse | null): Product[] =>
	(body?.products ?? [])
		.filter((raw) => typeof raw.code === 'string')
		.map((raw) => normaliseProduct(raw.code as string, raw));

/** The Open Food Facts full-text search service. The end-to-end tests stub it too. */
const searchApi = () =>
	(env as { OFF_SEARCH_API?: string }).OFF_SEARCH_API || 'https://search.openfoodfacts.org';

interface SearchHit {
	code?: string;
	product_name?: string;
	brands?: string[] | string;
	image_front_small_url?: string;
}

/** Search results carry brands as tags such as "xx:weetabix". */
function brandOf(brands: SearchHit['brands']): string {
	const first = (Array.isArray(brands) ? brands[0] : brands?.split(',')[0]) ?? '';
	return first
		.replace(/^[a-z]{2}:/, '')
		.replace(/-/g, ' ')
		.trim()
		.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/** Full-text product search by name or brand. Returns null if the search failed. */
export async function searchProducts(
	query: string,
	fetcher: typeof fetch
): Promise<ProductSummary[] | null> {
	const url =
		`${searchApi()}/search?page_size=24&langs=en` +
		`&fields=code,product_name,brands,image_front_small_url&q=${encodeURIComponent(query)}`;
	const body = await cachedJson<{ hits?: SearchHit[] }>(url, 60 * 60, fetcher);
	if (!body) return null;
	return (body.hits ?? [])
		.filter((hit) => hit.code && isBarcode(hit.code) && hit.product_name?.trim())
		.map((hit) => ({
			code: hit.code as string,
			name: (hit.product_name as string).trim(),
			brand: brandOf(hit.brands),
			image: hit.image_front_small_url ?? ''
		}));
}

const WANTED = 4;

/** Extra fields used to judge whether a product record is good enough to suggest. */
const QUALITY_FIELDS = 'states_tags,unique_scans_n';

/** A record is only suggested if its ingredients are complete, in English, and it is widely scanned. */
function isReliable(raw: Record<string, unknown>): boolean {
	const states = Array.isArray(raw.states_tags) ? raw.states_tags : [];
	return (
		states.includes('en:ingredients-completed') &&
		typeof raw.ingredients_text_en === 'string' &&
		raw.ingredients_text_en.trim() !== '' &&
		typeof raw.unique_scans_n === 'number' &&
		raw.unique_scans_n >= 10
	);
}

/**
 * Finds popular products in the same category that list none of the given
 * allergens. It starts with the most specific category and widens the search
 * until it has enough. `country` is a two-letter code used to prefer products
 * sold where the person is.
 *
 * Open Food Facts filters out products tagged with the allergens, and each
 * candidate is then checked again with our own reading of its ingredients.
 */
export async function findAlternatives(
	product: Product,
	avoid: string[],
	country: string,
	fetcher: typeof fetch
): Promise<ProductSummary[]> {
	const api = offApi();
	// "ie.openfoodfacts.org" only lists products sold in Ireland, and so on.
	const base =
		api === 'https://world.openfoodfacts.org' && /^[a-z]{2}$/.test(country)
			? `https://${country}.openfoodfacts.org`
			: api;
	// Sorted so that the same set of allergens always shares one cache entry.
	const exclude = [...avoid]
		.sort()
		.map((id) => `-en:${id}`)
		.join(',');

	const found = new Map<string, ProductSummary>();
	for (const category of product.categories) {
		const url =
			`${base}/api/v2/search?categories_tags=${encodeURIComponent(`en:${category}`)}` +
			`&allergens_tags=${exclude}&traces_tags=${exclude}` +
			`&page_size=50&sort_by=unique_scans_n&fields=${OFF_FIELDS},${QUALITY_FIELDS}`;
		const body = await cachedJson<SearchResponse>(url, 24 * 60 * 60, fetcher);

		const reliable = { products: (body?.products ?? []).filter(isReliable) };
		for (const candidate of toProducts(reliable)) {
			if (candidate.code === product.code || !candidate.name) continue;
			if (assess(candidate, avoid).verdict !== 'no-match') continue;
			// A product called "Nut spread" with no nuts in its ingredients has bad data.
			if (analyseIngredients(candidate.name).some((f) => avoid.includes(f.id))) continue;
			found.set(candidate.code, summarise(candidate));
			if (found.size >= WANTED) return [...found.values()];
		}
	}
	return [...found.values()];
}
