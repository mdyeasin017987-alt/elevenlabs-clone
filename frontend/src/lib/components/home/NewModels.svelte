<script lang="ts">
	import { onMount } from 'svelte';
	import { Box } from '@lucide/svelte';
	import { listModels } from '#lib/api/models';
	import ModelCard from '#lib/components/models/ModelCard.svelte';
	import { SectionHeading } from '#lib/components/ui';
	import type { TtsModel } from '#lib/types/tts';

	let model = $state<TtsModel | null>(null);
	let errorMessage = $state('');

	onMount(async () => {
		const result = await listModels({ mockSessionHint: true });
		if (!result.ok) {
			errorMessage = result.error.message;
			return;
		}
		model = result.data[0] ?? null;
	});
</script>

<section class="space-y-4" aria-labelledby="models-title">
	<SectionHeading id="models-title" title="New Models" icon={Box} href="/models" linkLabel="View all models" />
	{#if errorMessage}
		<p class="text-sm text-destructive" role="alert">{errorMessage}</p>
	{:else if model}
		<ModelCard {model} />
	{:else}
		<p class="text-sm text-muted-foreground" role="status">Loading models…</p>
	{/if}
</section>
