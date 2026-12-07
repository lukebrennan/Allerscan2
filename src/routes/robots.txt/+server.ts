import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) =>
	new Response(
		['User-agent: *', 'Allow: /', 'Disallow: /lookup', 'Disallow: /api/', '', `Sitemap: ${url.origin}/sitemap.xml`, ''].join(
			'\n'
		),
		{ headers: { 'content-type': 'text/plain', 'cache-control': 'public, max-age=3600' } }
	);
