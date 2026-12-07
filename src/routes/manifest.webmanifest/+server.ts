import { isAllergenId } from '#lib/allergens.ts';
import type { RequestHandler } from './$types';

/**
 * The web app manifest. On iPhone an app added to the home screen gets its own
 * empty storage, so the allergens chosen in Safari would be lost. The page asks
 * for this manifest with the current allergens in `?a=`, and they are written
 * into the start URL so the installed app can pick them up on first launch.
 */
export const GET: RequestHandler = ({ url }) => {
	const allergens = (url.searchParams.get('a') ?? '').split(',').filter(isAllergenId);
	const manifest = {
		id: '/',
		name: 'AllerScan: Food Allergen Scanner',
		short_name: 'AllerScan',
		description: 'Scan a food barcode and check it against your allergens.',
		start_url: allergens.length > 0 ? `/scan?a=${allergens.join(',')}` : '/scan',
		scope: '/',
		display: 'standalone',
		background_color: '#f5f6f1',
		theme_color: '#14684c',
		icons: [
			{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
			{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
			{ src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
		]
	};
	return new Response(JSON.stringify(manifest), {
		headers: { 'content-type': 'application/manifest+json', 'cache-control': 'public, max-age=3600' }
	});
};
