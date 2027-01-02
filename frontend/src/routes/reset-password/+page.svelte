<script lang="ts">
	import { onMount } from 'svelte';
	import { resetPassword } from '#lib/api/auth';
	import { Button, Input } from '#lib/components/ui';
	import * as Field from '#lib/components/ui/field';

	let token = $state('');
	let password = $state('');
	let confirm = $state('');
	let loading = $state(false);
	let message = $state('');
	let failed = $state(false);

	onMount(() => {
		token = new URLSearchParams(window.location.search).get('token') ?? '';
		if (!token) {
			message = 'The password reset link is missing its token.';
			failed = true;
		}
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		message = '';
		failed = false;
		if (password.length < 8) {
			message = 'Password must be at least 8 characters.';
			failed = true;
			return;
		}
		if (password !== confirm) {
			message = 'The passwords do not match.';
			failed = true;
			return;
		}
		loading = true;
		const result = await resetPassword({ token, password });
		loading = false;
		if (!result.ok) {
			message = result.error.message;
			failed = true;
			return;
		}
		message = result.data.message;
	}
</script>

<svelte:head>
	<title>Reset password · TalkingBirds</title>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-lg items-center px-6">
	<section class="w-full space-y-5 rounded-xl border p-6">
		<h1 class="text-2xl font-semibold">Set a new password</h1>
		{#if message}
			<p role="status" class="text-sm {failed ? 'text-destructive' : 'text-emerald-600'}">{message}</p>
		{/if}
		<form onsubmit={submit} class="space-y-4">
			<Field.Field>
				<Field.Label for="new-password">New password</Field.Label>
				<Input id="new-password" type="password" autocomplete="new-password" required bind:value={password} />
			</Field.Field>
			<Field.Field>
				<Field.Label for="confirm-password">Confirm password</Field.Label>
				<Input id="confirm-password" type="password" autocomplete="new-password" required bind:value={confirm} />
			</Field.Field>
			<Button type="submit" class="w-full" disabled={loading || !token}>{loading ? 'Updating...' : 'Reset password'}</Button>
		</form>
		<a href="/sign-in" class="text-sm underline">Back to sign in</a>
	</section>
</main>
