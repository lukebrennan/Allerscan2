import { searchProducts } from '#lib/server/search.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, fetch }) => {
	const query = (url.searchParams.get('q') ?? '').trim().slice(0, 80);
	if (query.length < 2) return { query, results: [], failed: false };

	const results = await searchProducts(query, fetch);
	return { query, results: results ?? [], failed: results === null };
};
