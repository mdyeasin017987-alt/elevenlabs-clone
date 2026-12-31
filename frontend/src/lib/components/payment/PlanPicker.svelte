<script lang="ts">
	import { flip } from 'svelte/animate';
	import { prefersReducedMotion } from 'svelte/motion';
	import { plans, type PlanId } from '#lib/payment/catalog';
	import { ink, tilt } from './ink';

	let { selected = $bindable() }: { selected: PlanId } = $props();
	let scrolledPast = $state(false);
	const ordered = $derived([...plans].sort((a, b) => Number(b.id === selected) - Number(a.id === selected)));

	function watch(node: HTMLElement) {
		const io = new IntersectionObserver(([e]) => (scrolledPast = !e.isIntersecting && e.boundingClientRect.top < 0));
		io.observe(node);
		return () => io.disconnect();
	}
</script>

<div {@attach watch} class="grid grid-cols-2 gap-2.5">
	{#each ordered as plan (plan.id)}
		{@const active = plan.id === selected}
		<div animate:flip={{ duration: prefersReducedMotion.current ? 0 : 450 }} class={active ? 'col-span-2' : ''}>
			<button
				type="button"
				aria-pressed={active}
				onclick={() => (selected = plan.id)}
				{@attach active ? tilt : undefined}
				class={[
					'relative isolate w-full overflow-hidden rounded-3xl border text-center transition-transform',
					active ? 'h-44 border-black bg-black text-white lg:h-60' : 'h-24 border-neutral-200 bg-white text-neutral-900'
				]}
			>
				{#if active}<canvas {@attach ink} class="absolute inset-0 -z-10 size-full" aria-hidden="true"></canvas>{/if}
				<span class="block text-sm">{plan.name}</span>
				<span class={['block font-extrabold tracking-tight', active ? 'text-6xl' : 'text-xl']}>৳{plan.amount}</span>
				<span class="block text-xs opacity-70">{plan.credits} credits/mo</span>
			</button>
		</div>
	{/each}
</div>

{#if scrolledPast}
	<nav aria-label="Plans" class="fixed inset-x-4 top-2 z-10 mx-auto flex max-w-md gap-1 rounded-full bg-white/85 p-1 shadow-lg backdrop-blur-xl lg:hidden">
		{#each plans as plan}
			<button
				type="button"
				aria-pressed={plan.id === selected}
				onclick={() => (selected = plan.id)}
				class="flex-1 rounded-full py-2 text-xs font-semibold text-black aria-pressed:bg-black aria-pressed:text-white"
			>{plan.name} ৳{plan.amount}</button>
		{/each}
	</nav>
{/if}
