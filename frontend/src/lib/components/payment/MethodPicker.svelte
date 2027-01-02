<script lang="ts">
	import { Bitcoin, Smartphone } from '@lucide/svelte';
	import { paymentMethods, type PaymentMethod } from '#lib/payment/catalog';

	let { selected = $bindable() }: { selected: PaymentMethod } = $props();
	const crypto = $derived(selected === 'Binance');
	const visible = $derived(paymentMethods.filter((m) => (m === 'Binance') === crypto));
	const tabs = [
		{ label: 'Mobile Banking', icon: Smartphone, first: 'bKash', crypto: false },
		{ label: 'Crypto', icon: Bitcoin, first: 'Binance', crypto: true }
	] as const;
</script>

<div class="mb-3 flex rounded-full bg-neutral-100 p-1">
	{#each tabs as tab}
		<button
			type="button"
			aria-pressed={crypto === tab.crypto}
			onclick={() => (selected = tab.first)}
			class="flex flex-1 items-center justify-center gap-2 rounded-full py-2 text-xs font-semibold text-neutral-500 transition aria-pressed:bg-white aria-pressed:text-black aria-pressed:shadow-sm"
		><tab.icon class="size-4" />{tab.label}</button>
	{/each}
</div>

<div class="grid grid-cols-[repeat(auto-fit,minmax(62px,1fr))] gap-2">
	{#each visible as method}
		<button
			type="button"
			aria-pressed={selected === method}
			onclick={() => (selected = method)}
			class="rounded-2xl border border-neutral-200 p-2 text-xs aria-pressed:border-2 aria-pressed:border-black aria-pressed:font-bold"
		>
			{#if method === 'Rocket'}
				<!-- rocket.svg নেই; official logo যোগ করলে এই {#if} সরিয়ে দিন -->
				<Smartphone class="mx-auto mb-1 h-11 w-7" aria-hidden="true" />
			{:else}
				<img src={`/payments/${method.toLowerCase()}.svg`} alt="" class="mx-auto mb-1 h-11 w-full object-contain" />
			{/if}
			{method}
		</button>
	{/each}
</div>
