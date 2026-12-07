<script lang="ts">
	let { invalid = false }: { invalid?: boolean } = $props();
</script>

<!-- A plain GET form, so looking up a barcode works before JavaScript loads. -->
<form class="lookup" action="/lookup" method="get">
	<label for="code">Or type the barcode number</label>
	<div class="row">
		<input
			id="code"
			name="code"
			inputmode="numeric"
			autocomplete="off"
			placeholder="e.g. 5000159461122"
			pattern="[0-9 ]{'{'}8,17{'}'}"
			required
			aria-describedby={invalid ? 'code-error' : undefined}
			aria-invalid={invalid}
		/>
		<button class="button secondary" type="submit">Check</button>
	</div>
	{#if invalid}
		<p id="code-error" class="error">
			That isn't a valid barcode. Enter the 8 to 14 digits printed under the bars.
		</p>
	{/if}
</form>

<style>
	.lookup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.4rem;
	}
	label {
		font-size: 0.9rem;
		color: var(--muted);
	}
	.row {
		display: flex;
		gap: 0.5rem;
	}
	input {
		flex: 1;
		min-width: 0;
		font: inherit;
		padding: 0.7rem 0.9rem;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--ink);
	}
	.error {
		margin: 0;
		color: var(--bad);
		font-size: 0.9rem;
	}
</style>
