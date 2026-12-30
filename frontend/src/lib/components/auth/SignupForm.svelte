<script lang="ts">
	import { goto } from '$app/navigation';
	import { register, resendVerification } from '#lib/api/auth';
	import { Button, Input } from '#lib/components/ui';
	import * as Field from '#lib/components/ui/field';
	import { prefillOnboardingName } from '#lib/onboarding.svelte';
	import { getApiConfig } from '#lib/api/config';
	import posthog from 'posthog-js';

	let fullName = $state('');
	let email = $state('');
	let password = $state('');
	let confirm = $state('');
	let submitted = $state(false);
	let loading = $state(false);
	let errorMessage = $state('');
	let successMessage = $state('');
    let resending = $state(false);

	async function resend() {
		resending = true;
		const result = await resendVerification({ email: email.trim() });
		resending = false;
		successMessage = result.ok ? result.data.message : result.error.message;
	}
	const tooShort = $derived(password.length > 0 && password.length < 8);
	const mismatch = $derived(confirm.length > 0 && password !== confirm);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		submitted = true;
		errorMessage = '';
		successMessage = '';
		if (password.length < 8 || password !== confirm) return;

		if (getApiConfig().isMockMode) {
			prefillOnboardingName(fullName);
			await goto('/onboarding');
			return;
		}

		loading = true;
		const result = await register({ fullName: fullName.trim(), email: email.trim(), password });
		loading = false;
		if (!result.ok) {
			errorMessage = result.error.message;
			return;
		}
		successMessage = result.data.message ?? 'Account created. Check your email to verify your address.';
	}
</script>


<form onsubmit={submit}>
	<Field.Group>
		<div class="flex flex-col gap-1">
			<h1 class="text-2xl font-bold tracking-tight">Create your account</h1>
			<p class="text-sm text-balance text-muted-foreground">Start creating realistic voices with TalkingBirds</p>
		</div>
		{#if errorMessage}
			<p role="alert" class="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{errorMessage}</p>
		{/if}
		{#if successMessage}
			<p role="status" class="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
	{successMessage}
	<button type="button" class="ml-1 font-semibold underline" onclick={resend} disabled={resending}>
		{resending ? 'Sending...' : 'Resend email'}
	</button>
</p>
		{/if}
		<Field.Field>
			<Field.Label for="signup-name">Full name</Field.Label>
			<Input id="signup-name" name="fullName" type="text" required autocomplete="name" placeholder="Your name" bind:value={fullName} />
		</Field.Field>
		<Field.Field>
			<Field.Label for="signup-email">Email</Field.Label>
			<Input id="signup-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" bind:value={email} />
		</Field.Field>
		<Field.Field>
			<Field.Label for="signup-password">Password</Field.Label>
			<Input id="signup-password" name="password" type="password" required autocomplete="new-password" bind:value={password} aria-invalid={tooShort || (submitted && password.length < 8)} />
			<Field.Description>Must be at least 8 characters long.</Field.Description>
			{#if tooShort}
				<Field.Error>Password must be at least 8 characters.</Field.Error>
			{/if}
		</Field.Field>
		<Field.Field>
			<Field.Label for="signup-confirm">Confirm password</Field.Label>
			<Input id="signup-confirm" name="confirm" type="password" required autocomplete="new-password" bind:value={confirm} aria-invalid={mismatch} />
			{#if mismatch}
				<Field.Error>Passwords do not match.</Field.Error>
			{/if}
		</Field.Field>
        <div class="relative my-2">
  <div class="absolute inset-0 flex items-center">
    <span class="w-full border-t"></span>
  </div>
  <div class="relative flex justify-center">
    <span class="bg-background px-3 text-xs text-muted-foreground">
      OR CONTINUE WITH
    </span>
  </div>
</div>

<a
  href={`${getApiConfig().apiBaseUrl}/auth/google`}
  onclick={() => posthog.__loaded && posthog.capture('oauth_sign_in_started', { provider: 'google', page: 'sign_up' })}
  class="flex h-10 w-full items-center justify-center gap-3 rounded-md border border-input bg-background text-sm font-medium transition-colors hover:bg-muted"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 48 48"
    aria-hidden="true"
  >
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.9c4.45-4.1 7.14-10.14 7.14-17.55z"/>
    <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.54 2.56 10.78l7.97-6.19z"/>
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.9l-7.62-5.9c-2.12 1.42-4.84 2.26-8.28 2.26-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
  </svg>
  Continue with Google
</a>
		<Field.Field>
			<Button type="submit" class="w-full" disabled={loading || Boolean(successMessage)}>{loading ? 'Creating account...' : 'Create account'}</Button>
		</Field.Field>
		<p class="text-center text-sm text-muted-foreground">
			Already have an account?
			<a href="/sign-in" class="font-semibold text-foreground underline-offset-4 hover:underline">Sign in</a>
		</p>
	</Field.Group>
</form>
