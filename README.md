# AllerScan 2

Scan a food barcode with your phone and check the product against your allergens.

AllerScan 2 is a ground-up rewrite of [AllerScan](https://github.com/lukebrennan/AllerScan), my final year project. The original was an Ionic and Firebase iOS app with five allergens and a hand-entered product list. This version is an installable web app that covers all 14 major allergens and uses the Open Food Facts database.

## What it does

- **Scans barcodes in the browser.** It uses the built-in `BarcodeDetector` where the browser has one and a WebAssembly build of ZXing everywhere else. There is nothing to install, and you can type a barcode instead.
- **Checks all 14 UK and EU allergens.** Gluten, milk, eggs, peanuts, tree nuts, soya, fish, crustaceans, molluscs, sesame, celery, mustard, lupin and sulphites.
- **Gives one of four answers.** Contains, may contain, no match, or not enough data. A product with no ingredient data is never reported as fine.
- **Needs no account.** Your allergens and scan history are stored on your device.
- **Works as an app.** It can be added to the home screen and shows previously viewed products offline.
- **Has a real page for every product.** Product pages are server-rendered with structured data, a sitemap and canonical URLs, so they can be found through search.

## How it works

| Part | Where |
| --- | --- |
| Allergen list | `src/lib/allergens.ts` |
| Verdict logic | `src/lib/verdict.ts` |
| Open Food Facts lookup and cache | `src/lib/server/products.ts` |
| Camera scanner | `src/routes/scan/+page.svelte`, `src/lib/detector.ts` |
| Product page | `src/routes/product/[barcode]/` |
| Saved allergens and history | `src/lib/store.svelte.ts` |

The app is built with SvelteKit and runs on Cloudflare Workers. Product lookups go to the Open Food Facts API and are cached in a D1 database for a week. The cache also feeds the sitemap and the "recently checked" list on the home page. If the database is missing, lookups still work.

## Running it locally

You need Node 22 or newer.

```bash
npm install
npm run db:local
npm run dev
```

Camera access needs HTTPS or `localhost`. To try the scanner on a phone, deploy it or put the dev server behind an HTTPS tunnel.

Other commands:

```bash
npm test          # unit tests for the verdict logic
npm run check     # type checking
npm run build     # production build
npm run preview   # run the production build locally
```

## Deploying

1. Create the database and put the id it prints into `wrangler.jsonc`, replacing the existing one:
   ```bash
   npx wrangler d1 create allerscan
   ```
2. Create the table:
   ```bash
   npm run db:remote
   ```
3. Build and deploy:
   ```bash
   npm run deploy
   ```

## Data and disclaimer

Product data comes from [Open Food Facts](https://world.openfoodfacts.org) and is available under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/). It is crowd-sourced and can be wrong or out of date.

AllerScan is a guide, not medical advice. Always read the label on the pack.
