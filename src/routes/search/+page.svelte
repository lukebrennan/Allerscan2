<script lang="ts">
	import BarcodeForm from '#lib/components/BarcodeForm.svelte';
	import ProductList from '#lib/components/ProductList.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo
	title="{data.query ? `"${data.query}"` : 'Search'} | AllerScan Product Search"
	description="Search food products by name and check their allergens with AllerScan."
	noindex
/>

<h1>Search products</h1>
<BarcodeForm value={data.query} label="Barcode or product name" />

{#if data.failed}
	<p class="status">The product database could not be reached. Please try again in a moment.</p>
{:else if data.query.length < 2}
	<p class="status muted">Type a product name or brand, for example "oat milk" or "Weetabix".</p>
{:else if data.results.length === 0}
	<p class="status">
		No products found for "{data.query}". Try a shorter name, or
		<a href="/label">check a photo of the label</a> instead.
	</p>
{:else}
	<h2>Results for "{data.query}"</h2>
	<ProductList products={data.results} />
{/if}

<style>
	.status {
		margin-top: 1.2rem;
	}
</style>
