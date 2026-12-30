<script lang="ts">
	import { Crown } from '@lucide/svelte';
	import { Button } from '#lib/components/ui';
	import { onMount } from 'svelte';
	import { loadPlan, plan } from '#lib/plan.svelte';
	import ProShader from './ProShader.svelte';

	let { variant = 'card', href = '/#pricing' }: { variant?: 'card' | 'strip'; href?: string } = $props();
	const button = 'rounded-full bg-[#2a0a1b] text-[#ffe3a3] hover:bg-[#4a1232]';

	onMount(() => void loadPlan());
</script>

{#if plan.status === 'free'}
<div class="relative isolate overflow-hidden rounded-xl p-3 text-[#2a0a1b]">
	<ProShader />
	<div class="flex items-center gap-2">
		<Crown class="size-5 shrink-0 text-white drop-shadow" />
		<div class="min-w-0 flex-1 leading-tight">
			<p class="truncate text-sm font-bold">Upgrade to pro</p>
			<p class="text-xs font-semibold">299 tk / month</p>
		</div>
		{#if variant === 'strip'}
			<Button {href} size="sm" class={button}>Upgrade</Button>
		{/if}
	</div>
	{#if variant === 'card'}
		<p class="my-2 text-xs font-medium">Better output and more credit.</p>
		<Button {href} size="sm" class="w-full {button}">Upgrade to pro</Button>
	{/if}
</div>
{/if}
