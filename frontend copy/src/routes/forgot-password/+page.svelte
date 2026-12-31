<script lang="ts">
	import { forgotPassword } from '#lib/api/auth';
	import { Button, Input } from '#lib/components/ui';
	import * as Field from '#lib/components/ui/field';

	let email = $state('');
	let loading = $state(false);
	let message = $state('');
	let failed = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		message = '';
		failed = false;
		loading = true;
		const result = await forgotPassword({ email: email.trim() });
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
	<title>Forgot password · TalkingBirds</title>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-lg items-center px-6">
	<section class="w-full space-y-5 rounded-xl border p-6">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold">Forgot your password?</h1>
			<p class="text-sm text-muted-foreground">
				Enter your email and we'll send you a link to set a new one.
			</p>
		</div>
		{#if message}
			<p role="status" class="text-sm {failed ? 'text-destructive' : 'text-emerald-600'}">{message}</p>
		{/if}
		<form onsubmit={submit} class="space-y-4">
			<Field.Field>
				<Field.Label for="forgot-email">Email</Field.Label>
				<Input id="forgot-email" type="email" autocomplete="email" required placeholder="you@example.com" bind:value={email} />
			</Field.Field>
			<Button type="submit" class="w-full" disabled={loading}>
				{loading ? 'Sending...' : 'Send reset link'}
			</Button>
		</form>
		<a href="/sign-in" class="text-sm underline">Back to sign in</a>
	</section>
</main>
