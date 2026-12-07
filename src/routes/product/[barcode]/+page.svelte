<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { allergenLabel, listLabels } from '#lib/allergens.ts';
	import Alternatives from '#lib/components/Alternatives.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import VerdictBanner from '#lib/components/VerdictBanner.svelte';
	import { displayName } from '#lib/product.ts';
	import { store } from '#lib/store.svelte.ts';
	import { assess } from '#lib/verdict.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const product = $derived(data.product);
	const name = $derived(displayName(product));
	// Many product names already start with the brand.
	const fullName = $derived(
		product.brand && !name.toLowerCase().includes(product.brand.toLowerCase())
			? `${product.brand} ${name}`
			: name
	);
	const result = $derived(assess(product, store.allergens));

	const summary = $derived.by(() => {
		if (!product.hasAllergenData) {
			return `${fullName} has no ingredient or allergen information yet.`;
		}
		const parts: string[] = [];
		if (product.allergens.length > 0) parts.push(`contains ${listLabels(product.allergens)}`);
		if (product.traces.length > 0) parts.push(`may contain ${listLabels(product.traces)}`);
		return parts.length > 0
			? `${fullName} ${parts.join(' and ')}.`
			: `${fullName} lists none of the 14 major allergens.`;
	});

	const updated = $derived(
		product.updated
			? new Date(product.updated * 1000).toLocaleDateString('en-GB', {
					day: 'numeric',
					month: 'long',
					year: 'numeric',
					timeZone: 'UTC'
				})
			: ''
	);

	const schema = $derived({
		'@context': 'https://schema.org',
		'@type': 'Product',
		name,
		...(product.brand && { brand: { '@type': 'Brand', name: product.brand } }),
		...(product.image && { image: product.image }),
		[`gtin${product.code.length}`]: product.code,
		description: summary,
		url: page.url.origin + page.url.pathname
	});

	// Save the scan once the saved allergens have loaded, and again if they change.
	$effect(() => {
		if (!store.ready) return;
		const entry = product;
		const verdict = result.verdict;
		// Recording reads and writes the history, which must not re-run this effect.
		untrack(() => store.record(entry, verdict));
	});
</script>

<Seo
	title="{fullName} Allergens and Ingredients | AllerScan"
	description="{summary} Check it against your own allergens with the free AllerScan barcode scanner."
	image={product.image}
	noindex={!product.name}
	{schema}
/>

<article>
	<header class="product">
		{#if product.image}
			<img src={product.image} alt="Front of pack: {fullName}" width="96" height="96" />
		{/if}
		<div>
			<h1>{name}</h1>
			<p class="muted">
				{[product.brand, product.quantity].filter(Boolean).join(' · ')}
				<span class="small">Barcode {product.code}</span>
			</p>
		</div>
	</header>

	<!-- The verdict depends on allergens saved in the browser, so it appears after load. -->
	{#if store.ready}
		<VerdictBanner {result} selected={store.allergens} />
	{:else}
		<div class="placeholder" aria-hidden="true"></div>
	{/if}

	<section>
		<h2>Allergens in {name}</h2>
		<p>{summary}</p>

		{#if product.allergens.length > 0}
			<h3>Contains</h3>
			<ul class="chips">
				{#each product.allergens as id (id)}
					<li class:mine={result.contains.includes(id)}>
						{allergenLabel(id)}
						{#if result.contains.includes(id)}<span class="visually-hidden">(one of yours)</span>{/if}
					</li>
				{/each}
			</ul>
		{/if}

		{#if product.traces.length > 0}
			<h3>May contain traces of</h3>
			<ul class="chips">
				{#each product.traces as id (id)}
					<li class:mine={result.traces.includes(id)}>
						{allergenLabel(id)}
						{#if result.traces.includes(id)}<span class="visually-hidden">(one of yours)</span>{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	{#if Object.keys(product.evidence).length > 0}
		<section>
			<h2>Found in the ingredients</h2>
			<p class="muted small">
				AllerScan reads the ingredients list itself as a second check on the database.
				{#if product.untagged.length > 0}
					It found {listLabels(product.untagged)}, which the database had not tagged.
				{/if}
			</p>
			<dl class="evidence">
				{#each Object.entries(product.evidence) as [id, terms] (id)}
					<dt>{allergenLabel(id)}</dt>
					<dd>{terms.join(', ')}</dd>
				{/each}
			</dl>
		</section>
	{/if}

	{#if product.ingredients}
		<section>
			<h2>Ingredients</h2>
			<p class="ingredients">{product.ingredients}</p>
		</section>
	{/if}

	{#if store.ready && (result.verdict === 'contains' || result.verdict === 'may-contain')}
		<Alternatives code={product.code} avoid={store.allergens} />
	{/if}

	<p class="muted small source">
		Data from
		<a href="https://world.openfoodfacts.org/product/{product.code}" rel="noopener">Open Food Facts</a
		>{#if updated}, last updated {updated}{/if}.
	</p>

	<a class="button" href="/scan">Scan another product</a>
</article>

<style>
	.product {
		display: flex;
		gap: 1rem;
		align-items: center;
		margin: 0.6rem 0 1.2rem;
	}
	.product img {
		width: 96px;
		height: 96px;
		object-fit: contain;
		background: #fff;
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.product h1 {
		margin-bottom: 0.2rem;
	}
	.product p {
		margin: 0;
	}
	.product .small {
		display: block;
	}
	.placeholder {
		min-height: 6.5rem;
		border-radius: var(--radius);
		border: 2px dashed var(--line);
	}
	h3 {
		font-size: 1rem;
		margin: 1.1rem 0 0.5rem;
	}
	.chips {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.chips li {
		padding: 0.3rem 0.8rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--surface);
		font-weight: 600;
	}
	.chips li.mine {
		border: 2px solid var(--bad);
		color: var(--bad);
	}
	.chips li.mine::before {
		content: '! ';
	}
	.evidence {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.3rem 1rem;
		margin: 0;
	}
	.evidence dt {
		font-weight: 650;
	}
	.evidence dd {
		margin: 0;
		color: var(--muted);
	}
	.ingredients {
		white-space: pre-line;
	}
	.source {
		margin-top: 1.6rem;
	}
</style>
