<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { LogOut, Moon, Sun } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { toggleMode } from 'mode-watcher';
	import { getMe, logout, refreshSession } from '#lib/api';
	import { BrandMark } from '#lib/components/ui';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import UpgradeSidebarCard from '#lib/components/shared/UpgradeSidebarCard.svelte';
	import { currentUser } from '#lib/data/dashboard';
	import { isActivePath, navGroups, settingsNavItem } from '#lib/data/navigation';
	import { claimOnboarding, loadOnboarding, onboardingState, roleLabel } from '#lib/onboarding.svelte';
	import type { AuthUser } from '#lib/types/auth';

	const sidebar = Sidebar.useSidebar();

	onMount(loadOnboarding);

	let profile = $state<AuthUser | null>(null);
	let loggingOut = $state(false);
	let logoutError = $state('');

	onMount(async () => {
		const result = await getMe({ mockSessionHint: true });
		if (result.ok) {
			profile = result.data;
			claimOnboarding(result.data.id);
		}
	});

	const displayName = $derived(
		onboardingState.firstName || profile?.fullName || currentUser.name
	);
	const displayWorkspace = $derived(
		onboardingState.role
			? `${roleLabel(onboardingState.role)} workspace`
			: profile?.workspaceName || currentUser.workspace
	);

	async function signOut() {
		if (loggingOut) return;
		loggingOut = true;
		logoutError = '';

		let result = await logout({ mockSessionHint: true });
		if (!result.ok && result.error.category === 'UNAUTHORIZED') {
			const refreshed = await refreshSession();
			if (refreshed.ok) result = await logout({ mockSessionHint: true });
		}
		if (!result.ok) {
			logoutError = result.error.message;
			loggingOut = false;
			return;
		}

		await goto('/sign-in');
	}

	// On phones the sidebar is a sheet: close it after every navigation.
	afterNavigate(() => sidebar.setOpenMobile(false));
</script>

<Sidebar.Root>
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg">
					{#snippet child({ props })}
						<a href="/" aria-label="TalkingBirds landing page" {...props}>
							<BrandMark compact />
							<span class="text-lg font-bold tracking-tight">TalkingBirds</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		{#each navGroups as group}
			<Sidebar.Group>
				<Sidebar.GroupLabel>{group.label}</Sidebar.GroupLabel>
				<Sidebar.GroupContent>
					<Sidebar.Menu>
						{#each group.items as item}
							{@const active = isActivePath(page.url.pathname, item.href)}
							<Sidebar.MenuItem>
								<Sidebar.MenuButton isActive={active}>
									{#snippet child({ props })}
										<a href={item.href} aria-current={active ? 'page' : undefined} {...props}>
											<item.icon />
											<span>{item.title}</span>
										</a>
									{/snippet}
								</Sidebar.MenuButton>
							</Sidebar.MenuItem>
						{/each}
					</Sidebar.Menu>
				</Sidebar.GroupContent>
			</Sidebar.Group>
		{/each}
	</Sidebar.Content>

	<Sidebar.Footer>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton isActive={isActivePath(page.url.pathname, settingsNavItem.href)}>
					{#snippet child({ props })}
						<a
							href={settingsNavItem.href}
							aria-current={isActivePath(page.url.pathname, settingsNavItem.href) ? 'page' : undefined}
							{...props}
						>
							<settingsNavItem.icon />
							<span>{settingsNavItem.title}</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>

			<!-- Light / dark toggle (mode-watcher adds/removes the `dark` class on <html>). -->
			<Sidebar.MenuItem>
				<Sidebar.MenuButton onclick={() => toggleMode()}>
					<Sun class="dark:hidden" />
					<Moon class="hidden dark:block" />
					<span class="dark:hidden">Light mode</span>
					<span class="hidden dark:inline">Dark mode</span>
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>

		<Sidebar.Separator />

		<UpgradeSidebarCard variant="card" />

		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg">
					{#snippet child({ props })}
						<button
							type="button"
							aria-label="Sign out"
							aria-busy={loggingOut}
							disabled={loggingOut}
							onclick={signOut}
							{...props}
						>
							<span
								class="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/15 text-xs font-bold text-brand"
								aria-hidden="true"
							>
								{displayName.trim().charAt(0).toUpperCase() || 'V'}
							</span>
							<span class="grid flex-1 text-left leading-tight">
								<span class="truncate text-sm font-semibold">{displayName}</span>
								<span class="truncate text-xs text-muted-foreground">{displayWorkspace}</span>
							</span>
							<LogOut class="size-4 text-muted-foreground" />
						</button>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
		{#if logoutError}
			<p class="px-2 text-xs text-destructive" role="alert">{logoutError}</p>
		{/if}
	</Sidebar.Footer>
</Sidebar.Root>
