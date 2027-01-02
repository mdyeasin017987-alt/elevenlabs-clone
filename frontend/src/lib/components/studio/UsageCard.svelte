<script lang="ts">
	import { onMount } from 'svelte';
	import { BarChart3 } from '@lucide/svelte';
	import { Card, CardContent, CardHeader, CardTitle, Progress } from '#lib/components/ui';
	import { getUsageSummary } from '#lib/api/usage';
	import type { UsageSummary } from '#lib/types/usage';

	let summary = $state<UsageSummary | null>(null);
	let errorMessage = $state('');

	onMount(async () => {
		const result = await getUsageSummary({ mockSessionHint: true });
		if (!result.ok) {
			errorMessage = result.error.message;
			return;
		}
		summary = result.data;
	});

	const remaining = $derived(summary?.creditsRemaining ?? 0);
	const percent = $derived(
		summary && summary.creditsLimit > 0
			? Math.min(
					100,
					Math.round(
						((summary.creditsUsed + summary.pendingCredits) / summary.creditsLimit) * 100
					)
				)
			: 0
	);
</script>

<Card id="usage">
	<CardHeader>
		<CardTitle class="flex items-center gap-2 text-sm">
			<BarChart3 class="size-4" />
			Usage
		</CardTitle>
	</CardHeader>
	<CardContent class="space-y-3">
		{#if errorMessage}
			<p class="text-sm text-destructive" role="alert">{errorMessage}</p>
		{:else if !summary}
			<p class="text-sm text-muted-foreground" role="status">Loading usage…</p>
		{:else}
			<div>
				<p class="text-3xl font-extrabold tracking-tight">{remaining.toLocaleString()}</p>
				<p class="text-sm text-muted-foreground">credits remaining this month</p>
			</div>
			<Progress value={percent} class="h-2" aria-label="Credits used or reserved this month" />
			<p class="text-xs text-muted-foreground">
				{summary.creditsUsed.toLocaleString()} used · {summary.pendingCredits.toLocaleString()} reserved of {summary.creditsLimit.toLocaleString()} credits ({percent}%)
			</p>
		{/if}
	</CardContent>
</Card>
