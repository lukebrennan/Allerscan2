import { env } from 'cloudflare:workers';
import { normaliseProduct, type Product } from '#lib/product.ts';

/** Open Food Facts asks every client to identify itself. */
export const OFF_HEADERS = { 'User-Agent': 'AllerScan/2.0 (allergen checker web app)' };

/** The Open Food Facts fields that `normaliseProduct` reads. */
export const OFF_FIELDS = [
	'code',
	'product_name',
	'product_name_en',
	'generic_name',
	'brands',
	'quantity',
	'image_front_url',
	'image_front_small_url',
	'categories_tags',
	'ingredients_text',
	'ingredients_text_en',
	'allergens_tags',
	'traces_tags',
	'last_modified_t'
].join(',');

/** Where the Open Food Facts API lives. The end-to-end tests point this at a local stub. */
export const offApi = () =>
	(env as { OFF_API?: string }).OFF_API || 'https://world.openfoodfacts.org';

/** Bumped when the shape of a cached product changes, so old rows are refetched. */
const CACHE_VERSION = 2;

/** Cached records are refreshed from Open Food Facts after a week. */
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

/** The D1 product cache. The app still works without it, only slower. */
const database = (): D1Database | undefined => env.DB;

const now = () => Math.floor(Date.now() / 1000);

export class LookupError extends Error {}

async function readCache(code: string): Promise<Product | null> {
	const db = database();
	if (!db) return null;
	try {
		const row = await db
			.prepare('SELECT data, fetched_at FROM products WHERE code = ?')
			.bind(code)
			.first<{ data: string; fetched_at: number }>();
		if (!row || now() - row.fetched_at > MAX_AGE_SECONDS) return null;
		const cached = JSON.parse(row.data) as Product & { v?: number };
		return cached.v === CACHE_VERSION ? cached : null;
	} catch {
		// The cache is an optimisation. A missing table or bad row is not fatal.
		return null;
	}
}

async function writeCache(product: Product): Promise<void> {
	const db = database();
	if (!db) return;
	try {
		await db
			.prepare(
				`INSERT INTO products (code, name, data, fetched_at) VALUES (?, ?, ?, ?)
				 ON CONFLICT(code) DO UPDATE SET
				   name = excluded.name, data = excluded.data, fetched_at = excluded.fetched_at`
			)
			.bind(product.code, product.name, JSON.stringify({ ...product, v: CACHE_VERSION }), now())
			.run();
	} catch {
		// See readCache.
	}
}

/**
 * Looks a barcode up, first in the D1 cache and then on Open Food Facts.
 * Returns null when Open Food Facts has no such product.
 */
export async function getProduct(
	code: string,
	fetcher: typeof fetch
): Promise<Product | null> {
	const cached = await readCache(code);
	if (cached) return cached;

	let response: Response;
	try {
		response = await fetcher(`${offApi()}/api/v2/product/${code}.json?fields=${OFF_FIELDS}`, {
			headers: OFF_HEADERS
		});
	} catch {
		throw new LookupError('Open Food Facts could not be reached');
	}
	if (response.status === 404) return null;
	if (!response.ok) throw new LookupError(`Open Food Facts returned ${response.status}`);

	const body = (await response.json()) as { status?: number; product?: Record<string, unknown> };
	if (body.status !== 1 || !body.product) return null;

	const product = normaliseProduct(code, body.product);
	await writeCache(product);
	return product;
}

export interface ProductLink {
	code: string;
	name: string;
	fetched_at: number;
}

/** Most recently looked-up named products, for internal links and the sitemap. */
export async function recentProducts(limit: number): Promise<ProductLink[]> {
	const db = database();
	if (!db) return [];
	try {
		const { results } = await db
			.prepare(
				`SELECT code, name, fetched_at FROM products
				 WHERE name != '' ORDER BY fetched_at DESC LIMIT ?`
			)
			.bind(limit)
			.all<ProductLink>();
		return results;
	} catch {
		return [];
	}
}
