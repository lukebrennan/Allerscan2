<script lang="ts">
	type Name = 'scan' | 'history' | 'profile' | 'cross' | 'warn' | 'check' | 'question' | 'torch';
	let { name, size = 24 }: { name: Name; size?: number } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if name === 'scan'}
		<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
		<path d="M8 9v6M11 9v6M14 9v6M16.5 9v6" />
	{:else if name === 'history'}
		<path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
		<path d="M3 3v5h5M12 7v5l3 2" />
	{:else if name === 'profile'}
		<circle cx="12" cy="8" r="4" />
		<path d="M4 21a8 8 0 0 1 16 0" />
	{:else if name === 'cross'}
		<circle cx="12" cy="12" r="9" />
		<path d="m9 9 6 6M15 9l-6 6" />
	{:else if name === 'warn'}
		<path d="M12 3 2.5 20h19L12 3Z" />
		<path d="M12 10v4M12 17.2v.3" />
	{:else if name === 'check'}
		<circle cx="12" cy="12" r="9" />
		<path d="m8 12.5 3 3 5-6" />
	{:else if name === 'question'}
		<circle cx="12" cy="12" r="9" />
		<path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.8v.3" />
	{:else if name === 'torch'}
		<path d="M8 3h8l-1 6h-6L8 3ZM9 9l-1 3v9h8v-9l-1-3M12 14v2" />
	{/if}
</svg>
