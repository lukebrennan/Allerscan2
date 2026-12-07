<script lang="ts">
	import { ALLERGENS } from '#lib/allergens.ts';
	import Seo from '#lib/components/Seo.svelte';
	import { store } from '#lib/store.svelte.ts';
</script>

<Seo
	title="My Allergens | AllerScan"
	description="Choose the allergens you avoid. AllerScan checks every product you scan against them."
	noindex
/>

<h1>My allergens</h1>
<p class="muted">
	Switch on everything you avoid. Your choices are saved on this device only and apply to every
	product you scan.
</p>

<ul>
	{#each ALLERGENS as allergen (allergen.id)}
		<li>
			<label class="card">
				<span>
					<strong>{allergen.label}</strong>
					<span class="muted small">{allergen.hint}</span>
				</span>
				<input
					type="checkbox"
					role="switch"
					checked={store.allergens.includes(allergen.id)}
					disabled={!store.ready}
					onchange={() => store.toggle(allergen.id)}
				/>
			</label>
		</li>
	{/each}
</ul>

<p class="status" role="status">
	{#if store.ready}
		{store.allergens.length === 0
			? 'No allergens selected yet.'
			: `Checking for ${store.allergens.length} ${store.allergens.length === 1 ? 'allergen' : 'allergens'}.`}
	{/if}
</p>

<a class="button" href="/scan">Scan a product</a>

<style>
	ul {
		list-style: none;
		padding: 0;
		margin: 1.2rem 0;
		display: grid;
		gap: 0.5rem;
	}
	label {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-block: 0.8rem;
		cursor: pointer;
	}
	label > span {
		display: grid;
	}
	/* A checkbox drawn as a switch: it keeps native keyboard and form behaviour. */
	input {
		appearance: none;
		flex: none;
		width: 3.1rem;
		height: 1.8rem;
		margin: 0;
		border-radius: 999px;
		background: var(--line);
		position: relative;
		cursor: pointer;
		transition: background 0.15s;
	}
	input::before {
		content: '';
		position: absolute;
		top: 0.2rem;
		left: 0.2rem;
		width: 1.4rem;
		height: 1.4rem;
		border-radius: 50%;
		background: #fff;
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);
		transition: translate 0.15s;
	}
	input:checked {
		background: var(--bad);
	}
	input:checked::before {
		translate: 1.3rem 0;
	}
	.status {
		min-height: 1.6em;
		font-weight: 600;
	}
	@media (prefers-reduced-motion: reduce) {
		input,
		input::before {
			transition: none;
		}
	}
</style>
