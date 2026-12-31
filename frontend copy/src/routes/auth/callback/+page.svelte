<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { refreshSession } from '#lib/api/auth';
  import { getApiConfig } from '#lib/api/config';

  let message = $state('Completing Google sign-in...');

  onMount(async () => {
    const config = getApiConfig();
    if (config.configError || config.isMockMode) {
      message = 'Backend configuration is unavailable.';
      return;
    }

    // The backend has already set the HttpOnly refresh cookie. Exchange it
    // for an in-memory access token without exposing tokens in the URL.
    const result = await refreshSession();
    if (!result.ok || !result.data.user) {
      message = 'Google authentication failed. Please try again.';
      return;
    }

    await goto('/home', { replaceState: true });
  });
</script>

<svelte:head>
  <title>Google Sign-in - TalkingBirds</title>
</svelte:head>

<div class="flex min-h-screen items-center justify-center p-6">
  <div class="text-center">
    <div
      class="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary"
    ></div>

    <h1 class="text-lg font-semibold">
      {message}
    </h1>
  </div>
</div>
