<script lang="ts">
	import { page } from '$app/state';

	interface Props {
		title: string;
		description: string;
		/** Keep personal and utility pages out of search results. */
		noindex?: boolean;
		image?: string;
		/** A schema.org object, emitted as JSON-LD. */
		schema?: Record<string, unknown>;
	}

	let { title, description, noindex = false, image, schema }: Props = $props();

	const canonical = $derived(page.url.origin + page.url.pathname);
	const ogImage = $derived(image || `${page.url.origin}/og.png`);
	// Escaping "<" stops product text from closing the script element early.
	const jsonLd = $derived(
		schema
			? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</${'script'}>`
			: ''
	);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	{#if noindex}
		<meta name="robots" content="noindex" />
	{:else}
		<link rel="canonical" href={canonical} />
	{/if}
	<meta property="og:site_name" content="AllerScan" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:image" content={ogImage} />
	<meta name="twitter:card" content="summary_large_image" />
	{@html jsonLd}
</svelte:head>
