import { recentProducts } from '#lib/server/products.ts';
import type { RequestHandler } from './$types';

/** The home and scan pages, plus every named product that has been looked up. */
export const GET: RequestHandler = async ({ url }) => {
	const products = await recentProducts(5000);
	const entries = [
		`<url><loc>${url.origin}/</loc></url>`,
		`<url><loc>${url.origin}/scan</loc></url>`,
		`<url><loc>${url.origin}/label</loc></url>`,
		...products.map(
			(p) =>
				`<url><loc>${url.origin}/product/${p.code}</loc><lastmod>${new Date(p.fetched_at * 1000).toISOString().slice(0, 10)}</lastmod></url>`
		)
	];
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`,
		{ headers: { 'content-type': 'application/xml', 'cache-control': 'public, max-age=3600' } }
	);
};
