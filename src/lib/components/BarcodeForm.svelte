<script lang="ts">
	interface Props {
		invalid?: boolean;
		value?: string;
		label?: string;
	}
	let { invalid = false, value = '', label = 'Or type a barcode or product name' }: Props = $props();
</script>

<!-- A plain GET form, so looking a product up works before JavaScript loads. -->
<form class="lookup" action="/lookup" method="get" role="search">
	<label for="q">{label}</label>
	<div class="row">
		<input
			id="q"
			name="q"
			type="search"
			autocomplete="off"
			enterkeyhint="search"
			placeholder="e.g. 5000159461122 or oat milk"
			maxlength="80"
			required
			{value}
			aria-describedby={invalid ? 'q-error' : undefined}
			aria-invalid={invalid}
		/>
		<button class="button secondary" type="submit">Check</button>
	</div>
	{#if invalid}
		<p id="q-error" class="error">
			That isn't a valid barcode. Enter the 8 to 14 digits printed under the bars, or a product name.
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
