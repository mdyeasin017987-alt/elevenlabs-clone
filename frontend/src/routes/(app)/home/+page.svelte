<script lang="ts">
	import { onMount } from 'svelte';
	import { ArrowRight, Sparkles } from '@lucide/svelte';
	import HomeHero from '#lib/components/home/HomeHero.svelte';
	//import NewModels from '#lib/components/home/NewModels.svelte';
	import QuickAccess from '#lib/components/home/QuickAccess.svelte';
	import TrendingVoices from '#lib/components/home/TrendingVoices.svelte';
	import UpgradeHomeBanner from '#lib/components/shared/UpgradeHomeBanner.svelte';
	import UsageCard from '#lib/components/studio/UsageCard.svelte';
	import { Badge, Button } from '#lib/components/ui';
	import { loadOnboarding, onboardingState, roleLabel } from '#lib/onboarding.svelte';

	onMount(loadOnboarding);

	const greeting = $derived(
		onboardingState.firstName
			? `Welcome to TalkingBirds, ${onboardingState.firstName} 👋`
			: 'Welcome to TalkingBirds 👋'
	);
</script>

<svelte:head>
	<title>Home - TalkingBirds</title>
</svelte:head>

<div class="flex flex-wrap items-center justify-between gap-3">
	<div class="flex flex-wrap items-center gap-2.5">
		<h1 class="text-xl font-bold tracking-tight">{greeting}</h1>
		{#if onboardingState.role}
			<Badge variant="secondary">{roleLabel(onboardingState.role)}</Badge>
		{/if}
	</div>
	{#if !onboardingState.completed}
		<Button href="/onboarding" variant="outline" size="sm" class="gap-1.5 rounded-full">
			<Sparkles class="size-3.5" />
			<span>Personalize workspace</span>
			<ArrowRight class="size-3.5" />
		</Button>
	{/if}
</div>

<HomeHero />
<UpgradeHomeBanner />
<TrendingVoices />
<QuickAccess />
<!-- <NewModels /> -->
<UsageCard />
