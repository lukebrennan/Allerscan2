<script lang="ts">
	import { allergenLabel } from '#lib/allergens.ts';
	import { analyseIngredients } from '#lib/analyser.ts';
	import Seo from '#lib/components/Seo.svelte';
	import VerdictBanner from '#lib/components/VerdictBanner.svelte';
	import { store } from '#lib/store.svelte.ts';
	import { assess } from '#lib/verdict.ts';

	let text = $state('');
	let status = $state<'idle' | 'reading' | 'failed'>('idle');
	let progress = $state(0);

	const findings = $derived(analyseIngredients(text));
	const result = $derived(
		assess(
			{
				allergens: findings.filter((f) => !f.trace).map((f) => f.id),
				traces: findings.filter((f) => f.trace).map((f) => f.id),
				hasAllergenData: true
			},
			store.allergens
		)
	);
	// A few stray characters are not an ingredients list.
	const hasText = $derived(text.trim().length >= 10);

	async function readPhoto(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		status = 'reading';
		progress = 0;
		try {
			// The text recognition engine is large, so it loads only when a photo is chosen.
			const { createWorker } = await import('tesseract.js');
			const worker = await createWorker('eng', 1, {
				logger: (m) => {
					if (m.status === 'recognizing text') progress = Math.round(m.progress * 100);
				}
			});
			const { data } = await worker.recognize(file);
			await worker.terminate();
			text = data.text.trim();
			status = 'idle';
		} catch {
			status = 'failed';
		}
		input.value = '';
	}
</script>

<Seo
	title="Check an Ingredients Label for Allergens | AllerScan"
	description="Photograph or paste a food ingredients list and AllerScan finds the allergens in it, including hidden ones like whey, semolina and tahini."
/>

<h1>Check an ingredients label</h1>
<p class="muted">
	For products that aren't in the database. Take a clear, close photo of the ingredients list, or
	type it in. The photo is read on your device and is never uploaded.
</p>

<label class="button photo">
	Take or choose a photo
	<input
		class="visually-hidden"
		type="file"
		accept="image/*"
		capture="environment"
		onchange={readPhoto}
		disabled={status === 'reading'}
	/>
</label>

<p class="status" role="status">
	{#if status === 'reading'}
		Reading the label… {progress}%
	{:else if status === 'failed'}
		The photo could not be read. Try again with more light, or type the ingredients below.
	{/if}
</p>

<label class="field">
	<span>Ingredients</span>
	<textarea
		bind:value={text}
		rows="7"
		placeholder="e.g. Wheat flour, sugar, whey powder, hazelnuts. May contain soya."
	></textarea>
</label>

{#if hasText}
	<p class="muted small">
		Check the text above matches the pack and correct any misread words. The result updates as you
		edit.
	</p>

	{#if store.ready}
		<VerdictBanner {result} selected={store.allergens} labelLink={false} />
	{/if}

	<section>
		<h2>Allergens found in this label</h2>
		{#if findings.length === 0}
			<p>None of the 14 major allergens were found in this text.</p>
		{:else}
			<dl>
				{#each findings as finding (finding.id)}
					<dt class:mine={store.allergens.includes(finding.id)}>
						{allergenLabel(finding.id)}
						{#if finding.trace}<span class="muted small">(may contain)</span>{/if}
					</dt>
					<dd>{finding.terms.join(', ')}</dd>
				{/each}
			</dl>
		{/if}
	</section>
{/if}

<style>
	.photo {
		margin-top: 0.4rem;
	}
	.photo:focus-within {
		outline: 3px solid var(--brand);
		outline-offset: 2px;
	}
	.status {
		min-height: 1.6em;
		margin: 0.8rem 0;
		font-weight: 600;
	}
	.field {
		display: grid;
		gap: 0.4rem;
		margin-bottom: 0.8rem;
	}
	.field span {
		font-size: 0.9rem;
		color: var(--muted);
	}
	textarea {
		width: 100%;
		font: inherit;
		padding: 0.7rem 0.9rem;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--ink);
		resize: vertical;
	}
	dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.4rem 1rem;
		margin: 0;
	}
	dt {
		font-weight: 650;
	}
	dt.mine {
		color: var(--bad);
	}
	dt.mine::before {
		content: '! ';
	}
	dd {
		margin: 0;
		color: var(--muted);
	}
</style>
