<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status === 404 ? 'Page not found' : 'Something went wrong'} | AllerScan</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<h1>{page.status === 404 ? 'Page not found' : 'Something went wrong'}</h1>
<p>{page.error?.message}</p>
<p><a class="button" href="/scan">Scan a product</a></p>
