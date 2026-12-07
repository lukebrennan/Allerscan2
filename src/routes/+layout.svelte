<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import '../app.css';
	import Icon from '#lib/components/Icon.svelte';
	import { store } from '#lib/store.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		const carried = page.url.searchParams.get('a');
		store.load(carried?.split(',') ?? []);
		// Tidy the handover parameter out of the address once it has been read.
		if (carried !== null) goto(page.url.pathname, { replaceState: true });
	});

	// Keeps the manifest's start URL in step with the chosen allergens (see the manifest route).
	const manifest = $derived(
		store.allergens.length > 0
			? `/manifest.webmanifest?a=${store.allergens.join(',')}`
			: '/manifest.webmanifest'
	);

	const links = [
		{ href: '/scan', label: 'Scan', icon: 'scan' },
		{ href: '/history', label: 'History', icon: 'history' },
		{ href: '/profile', label: 'My allergens', icon: 'profile' }
	] as const;
</script>

<svelte:head>
	<link rel="manifest" href={manifest} />
</svelte:head>

<a class="skip" href="#main">Skip to content</a>

<header>
	<a class="brand" href="/">
		<img src="/favicon.svg" alt="" width="28" height="28" />
		AllerScan
	</a>
	<nav aria-label="Main">
		{#each links as link (link.href)}
			<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
				<Icon name={link.icon} />
				<span>{link.label}</span>
			</a>
		{/each}
	</nav>
</header>

<main id="main">
	{@render children()}
</main>

<footer>
	<p>
		AllerScan is a guide, not medical advice. Product data can be wrong or out of date, so always
		read the label on the pack.
	</p>
	<p>
		Product data from <a href="https://world.openfoodfacts.org" rel="noopener">Open Food Facts</a>,
		available under the Open Database Licence.
	</p>
	<p>Created by <a href="https://lukebrennan.ie">Luke Brennan</a>.</p>
</footer>

<style>
	.skip {
		position: absolute;
		left: -999px;
	}
	.skip:focus {
		left: 0.5rem;
		top: 0.5rem;
		z-index: 20;
		background: var(--surface);
		padding: 0.5rem 0.8rem;
		border-radius: 8px;
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		max-width: 46rem;
		margin: 0 auto;
		padding: 0.9rem 1.1rem;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 750;
		font-size: 1.15rem;
		color: var(--ink);
		text-decoration: none;
	}

	/* On phones the navigation is a tab bar within thumb reach. */
	nav {
		position: fixed;
		inset: auto 0 0 0;
		z-index: 10;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		height: calc(var(--nav-height) + env(safe-area-inset-bottom));
		padding-bottom: env(safe-area-inset-bottom);
		background: var(--surface);
		border-top: 1px solid var(--line);
	}

	nav a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.1rem;
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--muted);
		text-decoration: none;
	}

	nav a[aria-current='page'] {
		color: var(--brand);
	}

	main {
		max-width: 46rem;
		margin: 0 auto;
		padding: 0.5rem 1.1rem 2rem;
	}

	footer {
		max-width: 46rem;
		margin: 0 auto;
		padding: 1.2rem 1.1rem calc(var(--nav-height) + env(safe-area-inset-bottom) + 1.5rem);
		border-top: 1px solid var(--line);
		color: var(--muted);
		font-size: 0.85rem;
	}

	footer p {
		margin: 0 0 0.5rem;
	}

	@media (min-width: 44rem) {
		nav {
			position: static;
			display: flex;
			gap: 1.4rem;
			height: auto;
			padding: 0;
			background: none;
			border: 0;
		}
		nav a {
			flex-direction: row;
			gap: 0.4rem;
			font-size: 0.95rem;
		}
		footer {
			padding-bottom: 2rem;
		}
	}
</style>
