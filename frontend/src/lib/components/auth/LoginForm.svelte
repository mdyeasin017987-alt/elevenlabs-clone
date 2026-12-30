<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { login, resendVerification } from '#lib/api/auth';
	import { Button, Input } from '#lib/components/ui';
	import * as Field from '#lib/components/ui/field';
	import { getApiConfig } from '#lib/api/config';
	import posthog from 'posthog-js';

	let email = $state('');
	let password = $state('');
	let loading = $state(false);
	let errorMessage = $state('');
	let notice = $state('');
	let resending = $state(false);

	const needsVerification = $derived(/verify your email/i.test(errorMessage));

	onMount(() => {
		const params = new URLSearchParams(window.location.search);
		if (params.get('reason') === 'expired') notice = 'Your session has expired. Please sign in again.';
		const oauthError = params.get('error');
		if (oauthError === 'account_conflict') {
			errorMessage = 'This email is already linked to a different Google account.';
		} else if (oauthError) {
			errorMessage = 'Google sign-in failed. Please try again.';
		}
	});

	async function resend() {
		if (!email.trim()) return;
		resending = true;
		const result = await resendVerification({ email: email.trim() });
		resending = false;
		errorMessage = '';
		notice = result.ok ? result.data.message : result.error.message;
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		errorMessage = '';
		notice = '';
		loading = true;
		if (getApiConfig().isMockMode) {
			loading = false;
			await goto('/home');
			return;
		}
		const result = await login({ email: email.trim(), password });
		loading = false;
		if (!result.ok) {
			errorMessage = result.error.message;
			return;
		}
		if (!result.data.user) {
			errorMessage = result.data.message ?? 'Please verify your email before signing in.';
			return;
		}
		await goto('/home');
	}
</script>

<form onsubmit={submit} aria-busy={loading}>
	<Field.Group>
		<div class="flex flex-col gap-1">
			<h1 class="text-2xl font-bold tracking-tight">Welcome back</h1>
			<p class="text-sm text-balance text-muted-foreground">Sign in to your TalkingBirds account</p>
		</div>
		{#if notice}
			<p role="status" class="rounded-md border border-border bg-muted px-3 py-2 text-sm">{notice}</p>
		{/if}
		{#if errorMessage}
			<p role="alert" class="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
				{errorMessage}
				{#if needsVerification}
					<button type="button" class="ml-1 font-semibold underline" onclick={resend} disabled={resending}>
						{resending ? 'Sending...' : 'Resend verification email'}
					</button>
				{/if}
			</p>
		{/if}
		<Field.Field>
			<Field.Label for="login-email">Email</Field.Label>
			<Input id="login-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" bind:value={email} />
		</Field.Field>
		<Field.Field>
			<Field.Label for="login-password">Password</Field.Label>
			<Input id="login-password" name="password" type="password" required autocomplete="current-password" bind:value={password} />
			<a href="/forgot-password" class="self-end text-xs text-muted-foreground underline-offset-4 hover:underline">Forgot password?</a>
		</Field.Field>
		<div class="relative my-2">
			<div class="absolute inset-0 flex items-center"><span class="w-full border-t"></span></div>
			<div class="relative flex justify-center"><span class="bg-background px-3 text-xs text-muted-foreground">OR CONTINUE WITH</span></div>
		</div>
		<a href={`${getApiConfig().apiBaseUrl}/auth/google`} onclick={() => posthog.__loaded && posthog.capture('oauth_sign_in_started', { provider: 'google', page: 'sign_in' })} class="flex h-10 w-full items-center justify-center gap-3 rounded-md border border-input bg-background text-sm font-medium transition-colors hover:bg-muted">
			Continue with Google
		</a>
		<Field.Field>
			<Button type="submit" class="w-full" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</Button>
		</Field.Field>
		<p class="text-center text-sm text-muted-foreground">
			Don't have an account?
			<a href="/sign-up" class="font-semibold text-foreground underline-offset-4 hover:underline">Sign up</a>
		</p>
	</Field.Group>
</form>
