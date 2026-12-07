import { recentProducts } from '#lib/server/products.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, setHeaders }) => {
	const invalid = url.searchParams.has('invalid');
	if (!invalid) setHeaders({ 'cache-control': 'public, max-age=300' });
	return {
		invalid,
		recent: await recentProducts(12)
	};
};
