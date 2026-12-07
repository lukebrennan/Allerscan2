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
	</div>
{/if}

<p class="actions">
	{#if missing}
		<a class="button" href="/label">Check a photo of the label</a>
	{/if}
	<a class="button secondary" href="/scan">Scan another product</a>
</p>
<BarcodeForm />

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin: 1.2rem 0;
	}
</style>
