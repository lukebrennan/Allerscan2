// A stand-in for Open Food Facts, so the end-to-end tests are fast and give the
// same result every time. It serves the product lookup, the category search
// used for alternatives, and the full-text search.
import { createServer } from 'node:http';

const PORT = 4999;

const products = {
	'5000159461122': {
		code: '5000159461122',
		product_name: 'Snickers',
		brands: 'Snickers',
		quantity: '50 g',
		allergens_tags: ['en:eggs', 'en:milk', 'en:peanuts', 'en:soybeans'],
		traces_tags: ['en:nuts'],
		categories_tags: ['en:snacks', 'en:chocolate-bars'],
		ingredients_text_en:
			'Milk chocolate (sugar, cocoa butter, skim milk, lactose, milkfat, soy lecithin), peanuts, corn syrup, palm oil, salt, egg whites.',
		last_modified_t: 1700000000
	},
	'1111111111116': {
		code: '1111111111116',
		product_name: 'Plain Dark Bar',
		brands: 'Stub Foods',
		categories_tags: ['en:snacks', 'en:chocolate-bars'],
		allergens_tags: [],
		traces_tags: [],
		states_tags: ['en:ingredients-completed'],
		unique_scans_n: 120,
		ingredients_text_en: 'Cocoa mass, sugar, cocoa butter, vanilla.'
	},
	'2222222222222': {
		code: '2222222222222',
		product_name: 'Peanut Crunch Bar',
		brands: 'Stub Foods',
		categories_tags: ['en:snacks', 'en:chocolate-bars'],
		// Deliberately untagged: only the ingredient analyser can rule this one out.
		allergens_tags: [],
		traces_tags: [],
		states_tags: ['en:ingredients-completed'],
		unique_scans_n: 300,
		ingredients_text_en: 'Sugar, peanuts, cocoa mass.'
	},
	'3333333333338': {
		code: '3333333333338',
		product_name: 'Mystery Tin',
		brands: 'Stub Foods'
	}
};

const send = (res, body) => {
	res.writeHead(200, { 'content-type': 'application/json' });
	res.end(JSON.stringify(body));
};

createServer((req, res) => {
	const url = new URL(req.url, `http://localhost:${PORT}`);

	const lookup = url.pathname.match(/^\/api\/v2\/product\/(\d+)\.json$/);
	if (lookup) {
		const product = products[lookup[1]];
		return send(res, product ? { status: 1, product } : { status: 0 });
	}

	if (url.pathname === '/api/v2/search') {
		const category = url.searchParams.get('categories_tags');
		return send(res, {
			products: Object.values(products).filter((p) => p.categories_tags?.includes(category))
		});
	}

	if (url.pathname === '/search') {
		const query = (url.searchParams.get('q') ?? '').toLowerCase();
		return send(res, {
			hits: Object.values(products)
				.filter((p) => p.product_name.toLowerCase().includes(query))
				.map((p) => ({ code: p.code, product_name: p.product_name, brands: [`xx:${p.brands}`] }))
		});
	}

	res.writeHead(404).end();
}).listen(PORT, () => console.log(`Open Food Facts stub on http://localhost:${PORT}`));
