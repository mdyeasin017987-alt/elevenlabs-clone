<script lang="ts">
	import { onMount } from 'svelte';
	import { verifyEmail } from '#lib/api/auth';

	let status = $state('Verifying your email address...');
	let failed = $state(false);

	onMount(async () => {
		const token = new URLSearchParams(window.location.search).get('token');
		if (!token) {
			status = 'The verification link is missing its token.';
			failed = true;
			return;
		}
		const result = await verifyEmail({ token });
		if (!result.ok) {
			status = result.error.message;
			failed = true;
			return;
		}
		status = result.data.message;
	});
</script>

<svelte:head>
	<title>Verify email · Dohnilabs</title>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-lg items-center px-6">
	<section class="w-full space-y-4 rounded-xl border p-6">
		<h1 class="text-2xl font-semibold">Email verification</h1>
		<p class:text-destructive={failed} role="status">{status}</p>
		<a href="/sign-in" class="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">Continue to sign in</a>
	</section>
</main>
