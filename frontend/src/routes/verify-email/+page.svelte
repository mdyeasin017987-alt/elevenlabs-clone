<script lang="ts">
	import { onMount } from 'svelte';
	import { refreshSession, verifyEmail } from '#lib/api/auth';
	import { Button, Input } from '#lib/components/ui';
	import * as Field from '#lib/components/ui/field';
	import { goto } from '$app/navigation';

	let token = $state('');
	let password = $state('');
	let loading = $state(false);
	let status = $state('Enter the password you used to sign up to finish verifying your email.');
	let failed = $state(false);

	onMount(() => {
		token = new URLSearchParams(window.location.search).get('token') ?? '';
		if (!token) {
			status = 'The verification link is missing its token.';
			failed = true;
		}
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		loading = true;
		failed = false;
		const result = await verifyEmail({ token, password });
		if (!result.ok) {
			loading = false;
			status = result.error.message;
			failed = true;
			return;
		}
		const session = await refreshSession();
		loading = false;
		if (session.ok && session.data.user) {
			status = 'Email verified. Redirecting to your dashboard...';
			await goto('/home', { replaceState: true });
			return;
		}
		status = result.data.message;
	}
</script>

<svelte:head>
	<title>Verify email · TalkingBirds</title>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-lg items-center px-6">
	<section class="w-full space-y-4 rounded-xl border p-6">
		<h1 class="text-2xl font-semibold">Email verification</h1>
		<p class:text-destructive={failed} role="status">{status}</p>
		<form onsubmit={submit} class="space-y-4">
			<Field.Field>
				<Field.Label for="verify-password">Password</Field.Label>
				<Input id="verify-password" type="password" autocomplete="current-password" required bind:value={password} />
			</Field.Field>
			<Button type="submit" class="w-full" disabled={loading || !token}>{loading ? 'Verifying...' : 'Verify email'}</Button>
		</form>
		<a href="/sign-in" class="text-sm underline">Continue to sign in</a>
	</section>
</main>
