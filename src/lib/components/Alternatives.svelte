<script lang="ts">
	import { listLabels } from '#lib/allergens.ts';
	import ProductList from './ProductList.svelte';

	let { code, avoid }: { code: string; avoid: string[] } = $props();

	type Item = { code: string; name: string; brand: string; image: string };
	let products = $state<Item[]>([]);
	let loading = $state(true);

	$effect(() => {
		const url = `/api/alternatives?code=${code}&avoid=${avoid.join(',')}`;
		const controller = new AbortController();
		loading = true;
		fetch(url, { signal: controller.signal })
			.then((r) => (r.ok ? r.json() : []))
			.then((list) => {
				products = list as Item[];
				loading = false;
			})
			.catch(() => {
				if (!controller.signal.aborted) {
					products = [];
					loading = false;
				}
			});
		return () => controller.abort();
	});
</script>

{#if loading}
	<p class="muted small" role="status">Looking for alternatives…</p>
{:else if products.length > 0}
	<section>
		<h2>Similar products without {listLabels(avoid)}</h2>
		<p class="muted small">
			Popular products in the same category that list none of your allergens. Open one to see its
			full check.
		</p>
		<ProductList {products} />
	</section>
{/if}
