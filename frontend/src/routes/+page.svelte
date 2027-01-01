<script lang="ts">
  import { onMount } from 'svelte';
  import { initLanding } from '#lib/components/landing-v2/effects.js';
  import SiteHeader from '#lib/components/landing-v2/SiteHeader.svelte';
  import HeroSection from '#lib/components/landing-v2/HeroSection.svelte';
  import ShowcaseSection from '#lib/components/landing-v2/ShowcaseSection.svelte';
  import StudioSection from '#lib/components/landing-v2/StudioSection.svelte';
  import StatementSection from '#lib/components/landing-v2/StatementSection.svelte';
  import PricingSection from '#lib/components/landing-v2/PricingSection.svelte';
  import SiteFooter from '#lib/components/landing-v2/SiteFooter.svelte';
  import '#lib/components/landing-v2/landing.css';

  onMount(() => initLanding());
</script>

<svelte:head>
  <title>TalkingBirds — Text to Speech in Bangla and English</title>
  <link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500&amp;display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=block" rel="stylesheet">
</svelte:head>

<div class="tb" id="top">
  <div class="bg-light-background text-light-on-background antialiased">
    <div class="w-full bg-light-background flex flex-col">
      <SiteHeader />
      <main id="home" class="pt-section pb-section px-gutter-md sm:px-page-margin flex flex-col gap-section">
        <HeroSection />
        <ShowcaseSection />
        <StudioSection />
        <StatementSection />
        <PricingSection />
      </main>
      <SiteFooter />
    </div>
  </div>
</div>
