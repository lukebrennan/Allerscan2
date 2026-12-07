<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { displayName } from '#lib/product.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { Verdict } from '#lib/verdict.ts';

	const labels: Record<Verdict, { text: string; icon: 'cross' | 'warn' | 'check' | 'question' }> = {
		contains: { text: 'Contains your allergens', icon: 'cross' },
		'may-contain': { text: 'May contain your allergens', icon: 'warn' },
		'no-match': { text: 'No match', icon: 'check' },
		unknown: { text: 'Not enough data', icon: 'question' },
		'no-profile': { text: 'No allergens were set', icon: 'question' }
	};

	const when = (at: number) =>
		new Date(at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
</script>

<Seo
	title="Scan History | AllerScan"
	description="The products you have scanned with AllerScan on this device."
	noindex
/>

<h1>Scan history</h1>

{#if !store.ready}
	<p class="muted">Loading…</p>
{:else if store.history.length === 0}
	<p class="muted">Products you scan will be listed here. The list is kept on this device only.</p>
	<a class="button" href="/scan">Scan a product</a>
{:else}
	<ul>
		{#each store.history as entry (entry.code)}
			<li>
				<a class="card {entry.verdict}" href="/product/{entry.code}">
					<Icon name={labels[entry.verdict].icon} size={28} />
					<span>
						<strong>{displayName(entry)}</strong>
						<span class="verdict">{labels[entry.verdict].text}</span>
						<span class="muted small">{[entry.brand, when(entry.at)].filter(Boolean).join(' · ')}</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
	<button class="button secondary" type="button" onclick={() => store.clearHistory()}>
		Clear history
	</button>
{/if}

<style>
	ul {
		list-style: none;
		padding: 0;
		margin: 1rem 0 1.4rem;
		display: grid;
		gap: 0.5rem;
	}
	a.card {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		color: var(--ink);
		text-decoration: none;
		--tone: var(--muted);
	}
	a.card :global(svg) {
		flex: none;
		color: var(--tone);
	}
	a.card > span {
		display: grid;
	}
	.verdict {
		color: var(--tone);
		font-weight: 600;
		font-size: 0.95rem;
	}
	.contains {
		--tone: var(--bad);
	}
	.may-contain {
		--tone: var(--warn);
	}
	.no-match {
		--tone: var(--good);
	}
</style>
