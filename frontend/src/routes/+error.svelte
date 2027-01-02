<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui';

	const status = $derived(page.status);
	const title = $derived(status === 404 ? 'Page not found' : 'Something went wrong');
</script>

<svelte:head>
	<title>{title} - TalkingBirds</title>
</svelte:head>

<main class="grid min-h-screen place-items-center p-6">
	<section class="w-full max-w-md rounded-3xl border bg-card p-8 text-center shadow-sm" aria-labelledby="error-title">
		<p class="text-sm font-semibold text-muted-foreground">Error {status}</p>
		<h1 id="error-title" class="mt-2 text-2xl font-bold">{title}</h1>
		<p class="mt-3 text-sm text-muted-foreground">
			The page could not be loaded. Return home or try the request again.
		</p>
		<div class="mt-6 flex justify-center gap-3">
			<Button href="/">Return home</Button>
			<Button variant="outline" onclick={() => location.reload()}>Try again</Button>
		</div>
	</section>
</main>
