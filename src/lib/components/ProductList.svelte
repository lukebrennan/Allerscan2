<script lang="ts">
	interface Item {
		code: string;
		name: string;
		brand: string;
		image: string;
	}
	let { products }: { products: Item[] } = $props();
</script>

<ul>
	{#each products as product (product.code)}
		<li>
			<a class="card" href="/product/{product.code}">
				{#if product.image}
					<img src={product.image} alt="" width="56" height="56" loading="lazy" />
				{:else}
					<span class="blank"></span>
				{/if}
				<span>
					<strong>{product.name}</strong>
					{#if product.brand}<span class="muted small">{product.brand}</span>{/if}
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
		padding: 0;
		margin: 0.8rem 0 0;
		display: grid;
		gap: 0.5rem;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
	}
	a {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		height: 100%;
		padding: 0.6rem 0.8rem;
		color: var(--ink);
		text-decoration: none;
	}
	img,
	.blank {
		flex: none;
		width: 56px;
		height: 56px;
		object-fit: contain;
		background: #fff;
		border-radius: 8px;
	}
	a > span:last-child {
		display: grid;
		min-width: 0;
	}
</style>
