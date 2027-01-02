<script lang="ts">
	import { Crown } from '@lucide/svelte';
	import { Button } from '#lib/components/ui';
	import { onMount } from 'svelte';
	import { loadPlan, plan } from '#lib/plan.svelte';
	import ProShader from './ProShader.svelte';

	let { href = '/#pricing' }: { href?: string } = $props();

	onMount(() => void loadPlan());
</script>

{#if plan.status === 'free'}
<section class="relative isolate flex flex-wrap items-center gap-4 overflow-hidden rounded-2xl p-4 text-[#2a0a1b] sm:p-5">
	<ProShader />
	<span class="grid size-11 shrink-0 place-items-center rounded-full border border-white/70 bg-white/30">
		<Crown class="size-6 text-white" />
	</span>
	<div class="min-w-48 flex-1">
		<h2 class="text-base font-bold">Upgrade to pro</h2>
		<p class="text-sm font-medium">Upgrade to pro for better output and more credit.</p>
	</div>
	<strong class="text-xl">299 tk<span class="text-xs font-semibold"> / month</span></strong>
	<Button {href} size="sm" class="rounded-full bg-[#2a0a1b] px-4 text-[#ffe3a3] hover:bg-[#4a1232]">Upgrade to pro</Button>
</section>
{/if}
