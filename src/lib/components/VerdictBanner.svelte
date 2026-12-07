<script lang="ts">
	import { listLabels } from '#lib/allergens.ts';
	import type { Assessment } from '#lib/verdict.ts';
	import Icon from './Icon.svelte';

	interface Props {
		result: Assessment;
		selected: string[];
		/** Offer the label checker when there is no data. Off on the label checker itself. */
		labelLink?: boolean;
	}
	let { result, selected, labelLink = true }: Props = $props();

	const copy = $derived.by(() => {
		switch (result.verdict) {
			case 'contains':
				return {
					icon: 'cross' as const,
					title: `Contains ${listLabels(result.contains)}`,
					body:
						result.traces.length > 0
							? `It may also contain ${listLabels(result.traces)}. This product does not suit your allergens.`
							: 'This product does not suit your allergens.'
				};
			case 'may-contain':
				return {
					icon: 'warn' as const,
					title: `May contain ${listLabels(result.traces)}`,
					body: 'The label warns of possible traces. Treat it as a risk unless you know otherwise.'
				};
			case 'no-match':
				return {
					icon: 'check' as const,
					title: 'No match with your allergens',
					body: `We checked for ${listLabels(selected)} and ${selected.length === 1 ? 'it is not' : 'none are'} listed for this product. Recipes change, so still read the pack.`
				};
			case 'unknown':
				return {
					icon: 'question' as const,
					title: 'Not enough data to check',
					body: 'This product has no ingredient or allergen information yet, so it cannot be checked. Read the pack.'
				};
			default:
				return {
					icon: 'profile' as const,
					title: 'Choose your allergens',
					body: 'Tell AllerScan what you avoid to get a personal result for every product.'
				};
		}
	});
</script>

<div class="banner {result.verdict}" role="status">
	<Icon name={copy.icon} size={40} />
	<div>
		<p class="title">{copy.title}</p>
		<p class="body">{copy.body}</p>
		{#if result.verdict === 'no-profile'}
			<a class="button" href="/profile">Set my allergens</a>
		{:else if result.verdict === 'unknown' && labelLink}
			<a class="button" href="/label">Check a photo of the label</a>
		{/if}
	</div>
</div>

<style>
	.banner {
		display: flex;
		gap: 0.9rem;
		align-items: flex-start;
		padding: 1.1rem;
		border-radius: var(--radius);
		border: 2px solid var(--tone);
		background: color-mix(in srgb, var(--tone) 12%, var(--surface));
		--tone: var(--muted);
	}
	.banner :global(svg) {
		flex: none;
		color: var(--tone);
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
	.no-profile {
		--tone: var(--brand);
	}
	.title {
		margin: 0;
		font-size: 1.3rem;
		font-weight: 700;
		line-height: 1.2;
	}
	.body {
		margin: 0.3rem 0 0;
	}
	.button {
		margin-top: 0.8rem;
	}
</style>
