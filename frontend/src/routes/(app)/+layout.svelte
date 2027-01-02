<script lang="ts">
	import { goto } from '$app/navigation';
	import { getApiConfig } from '#lib/api/config';
	import { onDestroy, onMount } from 'svelte';
	import { apiClient } from '#lib/api/client';
	import { refreshSession } from '#lib/api/auth';
	import AppHeader from '#lib/components/layout/AppHeader.svelte';
	import AppSidebar from '#lib/components/layout/AppSidebar.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let checkingSession = $state(true);
	let sessionError = $state('');
	// Restore the sidebar state saved by Sidebar.Provider.
	let sidebarOpen = $state(
		typeof document === 'undefined' || !document.cookie.split('; ').includes('sidebar_state=false')
	);

	onDestroy(() => apiClient.setUnauthorizedHandler(undefined));
		
	onMount(async () => {
		if (getApiConfig().isMockMode) {
			checkingSession = false;
			return;
		}

		apiClient.setUnauthorizedHandler(() => {
			void goto('/sign-in?reason=expired');
		});

		const result = await refreshSession();
		if (!result.ok) {
			if (result.error.category === 'UNAUTHORIZED') {
				await goto('/sign-in?reason=expired');
				return;
			}
			sessionError = result.error.message;
			checkingSession = false;
			return;
		}

		if (!result.data.user) {
			await goto('/sign-in?reason=expired');
			return;
		}
		checkingSession = false;
	});
</script>

{#if checkingSession}
	<div class="grid min-h-screen place-items-center text-sm text-muted-foreground" role="status">
		Checking your session…
	</div>
{:else if sessionError}
	<div class="grid min-h-screen place-items-center p-6 text-center">
		<p role="alert" class="max-w-md text-sm text-destructive">{sessionError}</p>
	</div>
{:else}
	<Sidebar.Provider bind:open={sidebarOpen}>
		<AppSidebar />
		<Sidebar.Inset class="min-w-0 bg-muted/30">
			<AppHeader />
			<div class="mx-auto w-full max-w-[1400px] flex-1 space-y-8 p-4 sm:p-6 lg:p-8">
				{@render children()}
			</div>
		</Sidebar.Inset>
	</Sidebar.Provider>
{/if}
