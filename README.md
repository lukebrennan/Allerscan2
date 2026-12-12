# AllerScan 2

[![CI](https://github.com/lukebrennan/Allerscan2/actions/workflows/ci.yml/badge.svg)](https://github.com/lukebrennan/Allerscan2/actions/workflows/ci.yml)

Scan a food barcode with your phone and check the product against your allergens.

**Live at [allerscan2.lukebrennan03.workers.dev](https://allerscan2.lukebrennan03.workers.dev)**

AllerScan 2 is a ground-up rewrite of [AllerScan](https://github.com/lukebrennan/AllerScan), my final year project. The original was an Ionic and Firebase iOS app with five allergens and a hand-entered product list. This version is an installable web app that covers all 14 major allergens, uses the Open Food Facts database, and reads ingredient lists itself.

| Choose allergens | Scan | Result | Alternatives | Label photo |
| --- | --- | --- | --- | --- |
| <img src="docs/profile.png" width="170" alt="Allergen switches on the My allergens page"> | <img src="docs/scan.png" width="170" alt="Camera scanning a barcode"> | <img src="docs/product.png" width="170" alt="Product page showing a Contains peanuts and milk result"> | <img src="docs/alternatives.png" width="170" alt="List of similar products without the chosen allergens"> | <img src="docs/label.png" width="170" alt="Allergens found in a photographed ingredients label"> |

## Features

- **Barcode scanning in the browser.** It uses the built-in `BarcodeDetector` where the browser has one and a WebAssembly build of ZXing everywhere else. There is nothing to install.
- **Search by name.** One box takes a barcode or a product name.
- **All 14 UK and EU allergens.** Gluten, milk, eggs, peanuts, tree nuts, soya, fish, crustaceans, molluscs, sesame, celery, mustard, lupin and sulphites.
- **Four honest answers.** Contains, may contain, no match, or not enough data. A product with no ingredient data is never reported as fine.
- **Ingredient analyser.** AllerScan reads the ingredients list itself and catches allergens behind names like whey, semolina and tahini. It runs as a second check on every database product and shows the words it found.
- **Label photo checker.** For products that are not in the database: photograph the ingredients and the text is read on the device with Tesseract, then analysed. The photo is never uploaded.
- **Safer alternatives.** When a product does not suit you, AllerScan suggests popular products from the same category that list none of your allergens.
- **No account.** Allergens and scan history are stored on the device.
- **Installable and offline-friendly.** It can be added to the home screen, and previously viewed products work offline.
- **Built to be found.** Product pages are server-rendered with structured data, canonical URLs and a sitemap.

## Architecture

```mermaid
flowchart LR
    subgraph Phone["Browser (installable web app)"]
        Scan["Scanner<br>BarcodeDetector or ZXing"]
        Label["Label checker<br>Tesseract OCR"]
        Store[("localStorage<br>allergens, history")]
        Verdict["Verdict<br>contains / may contain /<br>no match / not enough data"]
    end

    subgraph Worker["Cloudflare Worker (SvelteKit)"]
        Pages["Server-rendered pages<br>/product/[barcode], /search"]
        Alt["/api/alternatives"]
        Analyser["Ingredient analyser"]
    end

    D1[("D1<br>product cache")]
    Edge[("Edge cache<br>search results")]
    OFF["Open Food Facts API"]

    Scan -- barcode --> Pages
    Pages --> D1
    Pages -- on cache miss --> OFF
    Alt --> Edge
    Edge -- on cache miss --> OFF
    OFF --> Analyser
    Analyser --> Pages
    Pages -- product and allergens --> Verdict
    Label -- ingredients text --> Verdict
    Store --> Verdict
    Verdict -. when unsuitable .-> Alt
```

The same analyser module runs in both places: on the server for database products and in the browser for photographed labels. The personal verdict is always worked out in the browser, so the server never learns anyone's allergens and product pages can be cached for everyone.

| Part | Where |
| --- | --- |
| Allergen list | `src/lib/allergens.ts` |
| Ingredient analyser | `src/lib/analyser.ts` |
| Verdict logic | `src/lib/verdict.ts` |
| Open Food Facts lookup and D1 cache | `src/lib/server/products.ts` |
| Name search and alternatives | `src/lib/server/search.ts` |
| Camera scanner | `src/routes/scan/+page.svelte`, `src/lib/detector.ts` |
| Label checker | `src/routes/label/+page.svelte` |
| Product page | `src/routes/product/[barcode]/` |
| Saved allergens and history | `src/lib/store.svelte.ts` |

## Running it locally

You need Node 22 or newer.

```bash
npm install
npm run db:local
npm run dev
```

Camera access needs HTTPS or `localhost`. To try the scanner on a phone, use the live site or put the dev server behind an HTTPS tunnel.

## Tests

```bash
npm test          # unit tests: analyser, verdict logic, product parsing
npm run test:e2e  # browser tests of the built app
npm run check     # type checking
```

The end-to-end tests run the production build in Chromium at phone size. They feed the camera a recorded frame of a real barcode, so the scanner is tested for real, and they point the app at a small stand-in for Open Food Facts (`tests/e2e/stub-server.mjs`) so results are the same on every run.

`npm run test:e2e` clears the local product cache and writes a `.dev.vars` file that points the app at the stand-in. The file is removed when the tests pass. If a run fails, delete `.dev.vars` before using `npm run dev` again.

Every push and pull request runs all three in GitHub Actions (`.github/workflows/ci.yml`).

## Deploying

Deploy from your machine:

```bash
npx wrangler login
npm run db:remote
npm run deploy
```

Or let CI deploy every push to `main` once the tests pass, by adding two repository secrets: `CLOUDFLARE_API_TOKEN` (a token with the "Edit Cloudflare Workers" template plus D1 edit) and `CLOUDFLARE_ACCOUNT_ID`.

To deploy to a different Cloudflare account, create a database with `npx wrangler d1 create allerscan` and put its id into `wrangler.jsonc`.

## Android app

The Android app is a Trusted Web Activity: a thin wrapper that opens the live site full screen, so the app and the web app always stay in sync. The wrapper is generated with [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) from `android/twa-manifest.json`, and `static/.well-known/assetlinks.json` links the site to the app's signing certificate.

```bash
cd android
npx @bubblewrap/cli update
npx @bubblewrap/cli build
```

The signing keystore is not in the repository.

## Data and disclaimer

Product data comes from [Open Food Facts](https://world.openfoodfacts.org) and is available under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/). It is crowd-sourced and can be wrong or out of date.

AllerScan is a guide, not medical advice. Always read the label on the pack.
