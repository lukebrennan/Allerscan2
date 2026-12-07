import { json } from '@sveltejs/kit';
import { isAllergenId } from '#lib/allergens.ts';
import { isBarcode } from '#lib/product.ts';
import { getProduct } from '#lib/server/products.ts';
import { findAlternatives } from '#lib/server/search.ts';
import type { RequestHandler } from './$types';

/** Products like `code` that list none of the allergens in `avoid`. */
export const GET: RequestHandler = async ({ url, request, fetch }) => {
	const code = url.searchParams.get('code') ?? '';
	const avoid = (url.searchParams.get('avoid') ?? '').split(',').filter(isAllergenId);
	if (!isBarcode(code) || avoid.length === 0) return json([]);

	const product = await getProduct(code, fetch).catch(() => null);
	if (!product) return json([]);

	const country = (request.headers.get('cf-ipcountry') ?? '').toLowerCase();
	const alternatives = await findAlternatives(product, avoid, country, fetch);
	// The answer depends on the visitor's country, so only their browser may cache it.
	return json(alternatives, { headers: { 'cache-control': 'private, max-age=3600' } });
};
