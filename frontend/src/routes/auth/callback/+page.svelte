<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { clearAccessToken, setAccessToken } from '#lib/api/token';
  import { getApiConfig } from '#lib/api/config';

  let message = $state('Completing Google sign-in...');

  onMount(async () => {
    const config = getApiConfig();

    const params = new URLSearchParams(
      window.location.hash.slice(1)
    );

    const accessToken = params.get('access_token');

    // Remove token from the visible URL immediately.
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );

    if (!accessToken) {
      message = 'Google authentication failed. Please try again.';
      return;
    }

    if (config.configError || config.isMockMode) {
      message = 'Backend configuration is unavailable.';
      return;
    }

    try {
      setAccessToken(accessToken);
      const response = await fetch(
        `${config.apiBaseUrl}/auth/me`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/json'
          },
          credentials: 'include'
        }
      );

      if (!response.ok) {
        throw new Error('Unable to verify your session');
      }

      const payload = await response.json();

      if (payload.success === false) {
        throw new Error('Unable to verify your session');
      }

      await goto('/home', { replaceState: true });
    } catch {
      clearAccessToken();
      message = 'Sign-in failed. Please try again.';
    }
  });
</script>

<svelte:head>
  <title>Google Sign-in - Dohnilabs</title>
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
