<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { Crown, House } from '@lucide/svelte';
	import { Button } from '#lib/components/ui';
	import { loadPlan, plan } from '#lib/plan.svelte';

	let { guest, href = '/#pricing' }: { guest?: Snippet; href?: string } = $props();

	onMount(() => void loadPlan());
</script>

{#if plan.status === 'guest'}
	{@render guest?.()}
{:else if plan.status === 'free'}
	<Button {href} size="sm" class="gap-1.5 rounded-full bg-linear-to-r from-[#ffd978] to-[#ff8fbd] px-4 font-semibold text-[#2a0a1b] hover:brightness-105">
		<Crown class="size-4" />
		Upgrade
	</Button>
{:else if plan.status !== 'loading'}
	<Button href="/home" size="sm" class="gap-1.5 rounded-full px-4">
		<House class="size-4" />
		Home
	</Button>
{/if}
