import { redirect } from '@sveltejs/kit';
import { isBarcode } from '#lib/product.ts';
import type { RequestHandler } from './$types';

/**
 * Target of the "barcode or product name" form. A barcode goes straight to its
 * product page and anything else becomes a name search.
 */
export const GET: RequestHandler = ({ url }) => {
	const query = (url.searchParams.get('q') ?? '').trim();
	const digits = query.replace(/\s/g, '');

	if (isBarcode(digits)) redirect(303, `/product/${digits}`);
	// Only digits, but not a barcode length: most likely a mistyped barcode.
	if (query === '' || /^\d+$/.test(digits)) redirect(303, '/?invalid');
	redirect(303, `/search?q=${encodeURIComponent(query)}`);
};
