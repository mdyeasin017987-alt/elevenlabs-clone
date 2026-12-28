<script lang="ts">
	import '#lib/components/landing/talkingbirds.css';
	import SiteHeader from '#lib/components/landing/SiteHeader.svelte';
	import HeroSection from '#lib/components/landing/HeroSection.svelte';
	import FeaturesSection from '#lib/components/landing/FeaturesSection.svelte';
	import UseCasesSection from '#lib/components/landing/UseCasesSection.svelte';
	import VoiceLibrarySection from '#lib/components/landing/VoiceLibrarySection.svelte';
	import ConversionSection from '#lib/components/landing/ConversionSection.svelte';
	import SiteFooter from '#lib/components/landing/SiteFooter.svelte';
</script>

<svelte:head>
	<title>talkingbirds — Voices that sound human</title>
	<meta
		name="description"
		content="Turn your words into natural, expressive speech with talkingbirds."
	/>
</svelte:head>

<div class="page-shell">
	<SiteHeader />
	<main>
		<HeroSection />
		<FeaturesSection />
		<UseCasesSection />
		<VoiceLibrarySection />
		<ConversionSection />
	</main>
	<SiteFooter />
</div>
