<script lang="ts">
	import { onMount } from 'svelte';
	import { listHistory } from '#lib/api/history';
	import type { HistoryItem } from '#lib/types/history';

	let { limit }: { limit?: number } = $props();
	let items = $state<HistoryItem[]>([]);
	let loading = $state(true);
	let errorMessage = $state('');

	onMount(async () => {
		const result = await listHistory({ page: 1, limit: limit ?? 20 }, { mockSessionHint: true });
		loading = false;
		if (!result.ok) {
			errorMessage = result.error.message;
			return;
		}
		items = result.data.items;
	});
</script>

<ul class="divide-y">
	{#if loading}
		<li class="py-3 text-sm text-muted-foreground" role="status">Loading history…</li>
	{:else if errorMessage}
		<li class="py-3 text-sm text-destructive" role="alert">{errorMessage}</li>
	{:else if !items.length}
		<li class="py-3 text-sm text-muted-foreground">No generated speech yet.</li>
	{:else}
		{#each items as item (item.generationId)}
			<li class="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
				<div class="min-w-0 flex-1">
					<p class="truncate text-sm font-semibold">{item.title}</p>
					<p class="truncate text-xs text-muted-foreground">
						{item.voiceName} · {new Date(item.createdAt).toLocaleString()}
					</p>
				</div>
				<span class="shrink-0 text-xs capitalize text-muted-foreground">{item.status}</span>
			</li>
		{/each}
	{/if}
</ul>
