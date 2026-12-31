<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { Download, Play, Trash2 } from '@lucide/svelte';
	import { deleteHistoryItem, listHistory } from '#lib/api/history';
	import { getTtsGenerationFile } from '#lib/api/tts';
	import { Button } from '#lib/components/ui';
	import type { HistoryItem } from '#lib/types/history';

	let { limit }: { limit?: number } = $props();
	let items = $state<HistoryItem[]>([]);
	let loading = $state(true);
	let errorMessage = $state('');
	let actionError = $state('');
	let busyId = $state('');
	let confirmId = $state('');
	let playing = $state<{ id: string; url: string } | null>(null);
	/** Audio already fetched, so play and download share one request. */
	const urls = new Map<string, string>();
	let destroyed = false;

	onMount(async () => {
		const result = await listHistory({ page: 1, limit: limit ?? 20 }, { mockSessionHint: true });
		loading = false;
		if (!result.ok) {
			errorMessage = result.error.message;
			return;
		}
		items = result.data.items;
	});

	onDestroy(() => {
		destroyed = true;
		for (const url of urls.values()) revoke(url);
	});

	function revoke(url: string) {
		if (url.startsWith('blob:')) URL.revokeObjectURL(url);
	}

	async function loadUrl(item: HistoryItem): Promise<string | null> {
		const cached = urls.get(item.id);
		if (cached) return cached;
		let url = item.audioUrl?.startsWith('data:') ? item.audioUrl : '';
		if (!url) {
			const file = await getTtsGenerationFile(item.generationId, { timeoutMs: 600_000 });
			if (destroyed) return null;
			if (!file.ok) {
				actionError = file.error.message;
				return null;
			}
			url = URL.createObjectURL(file.data);
		}
		urls.set(item.id, url);
		return url;
	}

	async function play(item: HistoryItem) {
		busyId = item.id;
		actionError = '';
		const url = await loadUrl(item);
		if (url) playing = { id: item.id, url };
		busyId = '';
	}

	async function download(item: HistoryItem) {
		busyId = item.id;
		actionError = '';
		const url = await loadUrl(item);
		if (url) {
			const link = document.createElement('a');
			link.href = url;
			link.download = `speech-${item.generationId.slice(0, 8)}.${item.outputFormat}`;
			link.click();
		}
		busyId = '';
	}

	async function remove(item: HistoryItem) {
		if (confirmId !== item.id) {
			confirmId = item.id;
			return;
		}
		confirmId = '';
		busyId = item.id;
		actionError = '';
		const result = await deleteHistoryItem(item.generationId, { mockSessionHint: true });
		busyId = '';
		if (!result.ok) {
			actionError = result.error.message;
			return;
		}
		if (playing?.id === item.id) playing = null;
		revoke(urls.get(item.id) ?? '');
		urls.delete(item.id);
		items = items.filter((other) => other.id !== item.id);
	}
</script>

{#if actionError}
	<p class="pb-3 text-sm text-destructive" role="alert">{actionError}</p>
{/if}

<ul class="divide-y">
	{#if loading}
		<li class="py-3 text-sm text-muted-foreground" role="status">Loading history…</li>
	{:else if errorMessage}
		<li class="py-3 text-sm text-destructive" role="alert">{errorMessage}</li>
	{:else if !items.length}
		<li class="py-3 text-sm text-muted-foreground">No generated speech yet.</li>
	{:else}
		{#each items as item (item.id)}
			<li class="space-y-2 py-3 first:pt-0 last:pb-0">
				<div class="flex flex-wrap items-center gap-2">
					<div class="min-w-0 flex-1 basis-40">
						<p class="truncate text-sm font-semibold">{item.title}</p>
						<p class="truncate text-xs text-muted-foreground">
							{item.voiceName} · {new Date(item.createdAt).toLocaleString()}
						</p>
					</div>
					<span class="shrink-0 text-xs capitalize text-muted-foreground">{item.status}</span>
					{#if item.canDownload}
						<Button variant="ghost" size="sm" disabled={busyId === item.id} onclick={() => play(item)} aria-label={`Play ${item.title}`}>
							<Play class="size-4" />
						</Button>
						<Button variant="ghost" size="sm" disabled={busyId === item.id} onclick={() => download(item)} aria-label={`Download ${item.title}`}>
							<Download class="size-4" />
						</Button>
					{/if}
					<Button
						variant={confirmId === item.id ? 'destructive' : 'ghost'}
						size="sm"
						disabled={busyId === item.id}
						onclick={() => remove(item)}
						onblur={() => (confirmId = '')}
						aria-label={confirmId === item.id ? `Confirm deleting ${item.title}` : `Delete ${item.title}`}
					>
						{#if confirmId === item.id}Delete?{:else}<Trash2 class="size-4" />{/if}
					</Button>
				</div>
				{#if playing?.id === item.id}
					<audio class="w-full" controls autoplay src={playing.url}>Your browser does not support audio playback.</audio>
				{/if}
			</li>
		{/each}
	{/if}
</ul>
