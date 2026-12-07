import { expect, test, type Page } from '@playwright/test';

const SNICKERS = '5000159461122';

async function chooseAllergens(page: Page, ...names: string[]) {
	await page.goto('/profile');
	for (const name of names) {
		await page.getByRole('switch', { name }).check();
	}
	await expect(page.getByRole('status')).toContainText(`Checking for ${names.length}`);
}

const verdict = (page: Page) => page.locator('.banner .title');

test('scanning a barcode with the camera shows a personal verdict', async ({ page }) => {
	await chooseAllergens(page, 'Peanuts');
	await page.goto('/scan');
	await page.waitForURL(`/product/${SNICKERS}`);

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Snickers');
	await expect(verdict(page)).toHaveText('Contains peanuts');
});

test('a "may contain" warning is reported separately from ingredients', async ({ page }) => {
	await chooseAllergens(page, 'Tree nuts');
	await page.goto(`/product/${SNICKERS}`);
	await expect(verdict(page)).toHaveText('May contain tree nuts');
});

test('a product with none of your allergens is a "no match"', async ({ page }) => {
	await chooseAllergens(page, 'Fish', 'Celery');
	await page.goto(`/product/${SNICKERS}`);
	await expect(verdict(page)).toHaveText('No match with your allergens');
	await expect(page.locator('.banner')).toContainText('We checked for fish and celery');
});

test('a product with no ingredient data is never called safe', async ({ page }) => {
	await chooseAllergens(page, 'Milk');
	await page.goto('/product/3333333333338');
	await expect(verdict(page)).toHaveText('Not enough data to check');
});

test('the ingredient analyser shows the words it found', async ({ page }) => {
	await page.goto(`/product/${SNICKERS}`);
	const evidence = page.locator('.evidence');
	await expect(evidence).toContainText('milk, lactose, milkfat');
	await expect(evidence).toContainText('egg');
});

test('safer alternatives leave out products with your allergens', async ({ page }) => {
	await chooseAllergens(page, 'Peanuts', 'Milk');
	await page.goto(`/product/${SNICKERS}`);

	const alternatives = page.locator('section', { hasText: 'Similar products without' });
	await expect(alternatives).toContainText('Plain Dark Bar');
	await expect(alternatives).not.toContainText('Peanut Crunch Bar');
});

test('searching by name leads to the product page', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('searchbox').fill('dark bar');
	await page.getByRole('button', { name: 'Check' }).click();

	await page.waitForURL('/search?q=dark%20bar');
	await page.getByRole('link', { name: /Plain Dark Bar/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plain Dark Bar');
});

test('typing a barcode goes straight to the product', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('searchbox').fill('5000 1594 61122');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.waitForURL(`/product/${SNICKERS}`);
});

test('an unknown barcode offers the label checker', async ({ page }) => {
	const response = await page.goto('/product/9999999999994');
	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Product not found');
	await expect(page.getByRole('link', { name: 'Check a photo of the label' })).toBeVisible();
});

test('the label checker finds allergens in typed ingredients', async ({ page }) => {
	await chooseAllergens(page, 'Milk', 'Sesame');
	await page.goto('/label');
	await page
		.getByRole('textbox', { name: 'Ingredients' })
		.fill('Wheat flour, sugar, whey powder, cocoa butter. May contain sesame.');

	await expect(verdict(page)).toHaveText('Contains milk');
	await expect(page.locator('.banner')).toContainText('may also contain sesame');
	await expect(page.locator('dl')).toContainText('whey');
	await expect(page.locator('dl')).not.toContainText('butter');
});

test('chosen allergens carry over into an installed app', async ({ page, browser }) => {
	await chooseAllergens(page, 'Peanuts', 'Milk');
	const manifestUrl = await page.locator('link[rel=manifest]').getAttribute('href');
	const manifest = await (await page.request.get(manifestUrl!)).json();
	expect(manifest.start_url).toBe('/scan?a=peanuts,milk');

	// A home screen app starts with empty storage, like a new browser context.
	const installed = await browser.newContext();
	const app = await installed.newPage();
	await app.goto(manifest.start_url);
	// The app reads the handover from the address, then removes it.
	await expect(app).not.toHaveURL(/a=/);
	await app.goto('/profile');
	await expect(app.getByRole('switch', { name: 'Peanuts' })).toBeChecked();
	await expect(app.getByRole('switch', { name: 'Milk' })).toBeChecked();
	await installed.close();
});

test('product pages carry the tags search engines need', async ({ page }) => {
	await page.goto(`/product/${SNICKERS}`);
	await expect(page).toHaveTitle('Snickers Allergens and Ingredients | AllerScan');
	await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
		'href',
		`http://localhost:4173/product/${SNICKERS}`
	);
	const schema = JSON.parse(
		(await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}'
	);
	expect(schema['@type']).toBe('Product');
	expect(schema.gtin13).toBe(SNICKERS);
});
