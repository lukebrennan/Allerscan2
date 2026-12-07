import { error } from '@sveltejs/kit';
import { isBarcode } from '#lib/product.ts';
import { getProduct, LookupError } from '#lib/server/products.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, fetch, setHeaders }) => {
	const code = params.barcode;
	if (!isBarcode(code)) error(404, 'That is not a valid barcode.');

	let product;
	try {
		product = await getProduct(code, fetch);
	} catch (e) {
		if (e instanceof LookupError) {
			error(502, 'The product database could not be reached. Please try again in a moment.');
		}
		throw e;
	}
	if (!product) error(404, 'This barcode is not in the product database yet.');

	// The page is the same for everyone: the personal verdict is added in the browser.
	setHeaders({ 'cache-control': 'public, max-age=300, s-maxage=3600' });
	return { product };
};
