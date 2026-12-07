<script lang="ts">
	import { page } from '$app/state';
	import BarcodeForm from '#lib/components/BarcodeForm.svelte';

	const code = $derived(page.params.barcode ?? '');
	const missing = $derived(page.status === 404 && /^\d{8,14}$/.test(code));
</script>

<svelte:head>
	<title>{missing ? 'Product not found' : 'Something went wrong'} | AllerScan</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<h1>{missing ? 'Product not found' : 'Something went wrong'}</h1>
<p>{page.error?.message}</p>

{#if missing}
	<div class="card">
		<p>
			<strong>We can't check barcode {code}.</strong> Because there is no data, treat this product
			as unknown and read the label on the pack.
		</p>
		<p>
			You can help the next person by
			<a href="https://world.openfoodfacts.org/cgi/product.pl?code={code}" rel="noopener nofollow">
				adding it to Open Food Facts</a
			>. It takes a couple of photos.
		</p>
	</div>
{/if}

<p class="actions">
	<a class="button" href="/scan">Scan another product</a>
</p>
<BarcodeForm />

<style>
	.actions {
		margin: 1.2rem 0;
	}
</style>
