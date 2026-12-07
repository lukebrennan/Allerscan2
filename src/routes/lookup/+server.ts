import { redirect } from '@sveltejs/kit';
import { isBarcode } from '#lib/product.ts';
import type { RequestHandler } from './$types';

/** Target of the "type the barcode" form: sends a valid code to its product page. */
export const GET: RequestHandler = ({ url }) => {
	const code = (url.searchParams.get('code') ?? '').replace(/\s/g, '');
	redirect(303, isBarcode(code) ? `/product/${code}` : '/?invalid');
};
