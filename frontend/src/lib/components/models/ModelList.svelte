<script lang="ts">
	import { onMount } from 'svelte';
	import { Box } from '@lucide/svelte';
	import { listModels } from '#lib/api/models';
	import { SectionHeading } from '#lib/components/ui';
	import type { TtsModel } from '#lib/types/tts';
	import ModelCard from './ModelCard.svelte';

	let models = $state<TtsModel[]>([]);
	let loading = $state(true);
	let errorMessage = $state('');

	onMount(async () => {
		const result = await listModels({ mockSessionHint: true });
		loading = false;
		if (!result.ok) {
			errorMessage = result.error.message;
			return;
		}
		models = result.data;
	});
</script>

<section class="space-y-4" aria-labelledby="models-list-title">
	<SectionHeading id="models-list-title" title="Models" icon={Box} />
	<div class="space-y-4">
		{#if loading}
			<p class="text-sm text-muted-foreground" role="status">Loading models…</p>
		{:else if errorMessage}
			<p class="text-sm text-destructive" role="alert">{errorMessage}</p>
		{:else if !models.length}
			<p class="text-sm text-muted-foreground">No models are currently available.</p>
		{/if}
		{#each models as model (model.id)}
			<ModelCard {model} />
		{/each}
	</div>
	<p class="text-sm text-muted-foreground">
		Choose a model based on its status, supported languages, and audio formats.
	</p>
</section>
