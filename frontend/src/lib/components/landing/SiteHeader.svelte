<script lang="ts">
	import TalkingbirdsMark from '#lib/components/landing/TalkingbirdsMark.svelte';

	let menuOpen = $state(false);
	const navItems = [
		{ label: 'Studio', href: '#features' },
		{ label: 'Voices', href: '#voices' },
		{ label: 'Use cases', href: '#use-cases' },
		{ label: 'About', href: '#footer' }
	];
</script>

<svelte:window onkeydown={(event) => { if (event.key === 'Escape') menuOpen = false; }} />

<header class="topbar">
	<div class="container topbar-inner">
		<a class="brand" href="/" aria-label="TalkingBirds home">
			<TalkingbirdsMark size={36} />
			<span class="brand-name">TalkingBirds</span>
		</a>
		<nav id="primary-nav" class={`desktop-nav${menuOpen ? ' open' : ''}`} aria-label="Main navigation">
			{#each navItems as item}
				<a href={item.href} class="nav-link" onclick={() => (menuOpen = false)}>{item.label}</a>
			{/each}
			<a href="/sign-in" class="nav-link mobile-signin" onclick={() => (menuOpen = false)}>Sign in</a>
		</nav>
		<div class="nav-actions">
			<a href="/sign-in" class="sign-in">Sign in</a>
			<a href="/sign-up" class="primary-cta nav-cta">
				<span>Start free</span>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7" /></svg>
			</a>
		</div>
		<button type="button" class={`menu-toggle${menuOpen ? ' open' : ''}`} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="primary-nav" onclick={() => (menuOpen = !menuOpen)}>
			<span></span><span></span>
		</button>
	</div>
</header>
