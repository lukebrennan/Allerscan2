<script lang="ts">
	import { page } from '$app/state';
	import { ALLERGENS } from '#lib/allergens.ts';
	import BarcodeForm from '#lib/components/BarcodeForm.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const faqs = [
		{
			q: 'How does AllerScan check a product?',
			a: 'It reads the barcode, looks the product up on Open Food Facts, and compares the allergens declared on the label with the ones you have chosen to avoid. It also reads the ingredients list itself as a second check.'
		},
		{
			q: 'What if a product is not in the database?',
			a: 'Take a photo of the ingredients list with the label checker. AllerScan reads the text from the photo on your device and checks it against your allergens.'
		},
		{
			q: 'Which allergens can it check for?',
			a: 'The 14 major allergens that UK and EU food law requires on a label: gluten, milk, eggs, peanuts, tree nuts, soya, fish, crustaceans, molluscs, sesame, celery, mustard, lupin and sulphites.'
		},
		{
			q: 'Does it include "may contain" warnings?',
			a: 'Yes. Ingredients and possible traces are reported separately, so you can see whether a product contains an allergen or only carries a cross-contamination warning.'
		},
		{
			q: 'Do I need an account?',
			a: 'No. Your allergens and scan history are saved on your own device and are never uploaded.'
		},
		{
			q: 'Can I rely on the result?',
			a: 'Use it as a quick first check. The data is crowd-sourced and recipes change, so always read the label on the pack before you eat something.'
		}
	];

	const schema = $derived({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebApplication',
				name: 'AllerScan',
				url: page.url.origin,
				applicationCategory: 'HealthApplication',
				operatingSystem: 'Any',
				description:
					'Free food allergen scanner. Scan a barcode and check the product against your allergens.',
				offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' }
			},
			{
				'@type': 'FAQPage',
				mainEntity: faqs.map((f) => ({
					'@type': 'Question',
					name: f.q,
					acceptedAnswer: { '@type': 'Answer', text: f.a }
				}))
			}
		]
	});
</script>

<Seo
	title="AllerScan: Free Food Allergen Barcode Scanner"
	description="Scan a food barcode, search by name or photograph the label, and instantly check a product against your allergens. Covers all 14 major allergens. Free, no account."
	{schema}
/>

<section class="hero">
	<h1>Scan a food barcode. Check it against your allergens.</h1>
	<p class="lead">
		AllerScan is a free allergen scanner that runs in your browser. Point your phone at a barcode
		and see in seconds whether the product contains, or may contain, anything you avoid.
	</p>
	<a class="button large" href="/scan"><Icon name="scan" /> Scan a barcode</a>
	<div class="manual">
		<BarcodeForm invalid={data.invalid} />
	</div>
</section>

<section>
	<h2>How the allergen scanner works</h2>
	<ol class="steps">
		<li class="card">
			<strong>Choose your allergens</strong>
			<span>Pick what you avoid from the 14 major food allergens. It stays on your device.</span>
		</li>
		<li class="card">
			<strong>Scan or search</strong>
			<span>Scan the barcode with your phone camera, or search for the product by name.</span>
		</li>
		<li class="card">
			<strong>Get a clear answer</strong>
			<span>Contains, may contain, no match, or not enough data. Never a guess.</span>
		</li>
	</ol>
</section>

<section>
	<h2>The 14 allergens AllerScan checks</h2>
	<ul class="allergens">
		{#each ALLERGENS as allergen (allergen.id)}
			<li><strong>{allergen.label}</strong> <span class="muted small">{allergen.hint}</span></li>
		{/each}
	</ul>
	<p><a href="/profile">Set your allergens</a> to personalise every result.</p>
</section>

<section>
	<h2>More than a barcode lookup</h2>
	<ul class="features">
		<li class="card">
			<strong>Ingredient analyser</strong>
			<span>
				AllerScan reads the ingredients list itself, so it catches allergens behind names like
				whey, semolina or tahini.
			</span>
		</li>
		<li class="card">
			<strong><a href="/label">Label photo checker</a></strong>
			<span>
				Product not in the database? Photograph the ingredients on the pack and check them on
				the spot.
			</span>
		</li>
		<li class="card">
			<strong>Safer alternatives</strong>
			<span>When a product doesn't suit you, see similar products that list none of your allergens.</span>
		</li>
	</ul>
</section>

{#if data.recent.length > 0}
	<section>
		<h2>Recently checked products</h2>
		<ul class="recent">
			{#each data.recent as product (product.code)}
				<li><a href="/product/{product.code}">{product.name} allergens</a></li>
			{/each}
		</ul>
	</section>
{/if}

<section>
	<h2>Frequently asked questions</h2>
	{#each faqs as faq (faq.q)}
		<details class="card">
			<summary>{faq.q}</summary>
			<p>{faq.a}</p>
		</details>
	{/each}
</section>

<style>
	.hero {
		padding: 1.2rem 0 0.5rem;
	}
	.lead {
		font-size: 1.15rem;
		color: var(--muted);
		max-width: 36rem;
	}
	.manual {
		margin-top: 1.4rem;
		max-width: 26rem;
	}
	.steps {
		list-style: none;
		counter-reset: step;
		display: grid;
		gap: 0.7rem;
		padding: 0;
		margin: 0;
	}
	.steps li {
		counter-increment: step;
		display: grid;
		gap: 0.2rem;
	}
	.features {
		list-style: none;
		display: grid;
		gap: 0.7rem;
		padding: 0;
		margin: 0;
	}
	.features li {
		display: grid;
		gap: 0.2rem;
		align-content: start;
	}
	.features span {
		color: var(--muted);
	}
	.steps strong::before {
		content: counter(step) '. ';
		color: var(--brand);
	}
	.steps span {
		color: var(--muted);
	}
	.allergens {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.45rem 1.5rem;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
	}
	.recent {
		padding-left: 1.2rem;
		columns: 2 14rem;
	}
	details {
		margin-bottom: 0.6rem;
	}
	summary {
		font-weight: 650;
		cursor: pointer;
	}
	details p {
		margin: 0.6rem 0 0;
	}
	@media (min-width: 44rem) {
		.steps,
		.features {
			grid-template-columns: repeat(3, 1fr);
		}
	}
</style>
