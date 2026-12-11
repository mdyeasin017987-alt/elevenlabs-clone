<script lang="ts">
	import { goto } from '$app/navigation';
	import { Button, Input } from '#lib/components/ui';
	import * as Field from '#lib/components/ui/field';
	import { getApiConfig } from '#lib/api/config';

	let submitted = $state(false);
	let errorMessage = $state('');

	function submit(event: SubmitEvent) {
		event.preventDefault();
		submitted = true;
		const config = getApiConfig();
		if (!config.isMockMode) {
			errorMessage = 'Sign-in is unavailable until a backend session service is configured.';
			return;
		}
		goto('/home');
	}
</script>

<form onsubmit={submit} aria-busy={submitted}>
	<Field.Group>
		<div class="flex flex-col gap-1">
			<h1 class="text-2xl font-bold tracking-tight">Welcome back</h1>
			<p class="text-sm text-balance text-muted-foreground">Sign in to your Dohnilabs account</p>
		</div>
		{#if errorMessage}
			<p role="alert" class="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{errorMessage}</p>
		{/if}
		<Field.Field>
			<Field.Label for="login-email">Email</Field.Label>
			<Input id="login-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" />
		</Field.Field>
		<Field.Field>
			<Field.Label for="login-password">Password</Field.Label>
			<Input id="login-password" name="password" type="password" required autocomplete="current-password" />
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
			<Button type="submit" class="w-full">Sign in</Button>
		</Field.Field>
		<p class="text-center text-sm text-muted-foreground">
			Don't have an account?
			<a href="/sign-up" class="font-semibold text-foreground underline-offset-4 hover:underline">Sign up</a>
		</p>
	</Field.Group>
</form>
