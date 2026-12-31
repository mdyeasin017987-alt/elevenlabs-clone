<script lang="ts">
	import { Settings, Sparkles } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import AppearanceSettings from '#lib/components/settings/AppearanceSettings.svelte';
	import {
		Badge,
		Button,
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle,
		SectionHeading,
		Separator
	} from '#lib/components/ui';
	import * as Field from '#lib/components/ui/field';
	import { Switch } from '#lib/components/ui/switch';
	import {
		languageLabel,
		loadOnboarding,
		onboardingState,
		purposeLabel,
		roleLabel,
		saveOnboarding
	} from '#lib/onboarding.svelte';

	onMount(loadOnboarding);
</script>

<svelte:head>
	<title>Settings - TalkingBirds</title>
</svelte:head>

<section class="max-w-2xl space-y-6" aria-labelledby="settings-title">
	<SectionHeading id="settings-title" title="Settings" icon={Settings} />

	<Card>
		<CardHeader class="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-start">
			<div class="space-y-1">
				<CardTitle>Workspace Profile</CardTitle>
				<CardDescription>
					Personalization preferences saved during your TalkingBirds onboarding.
				</CardDescription>
			</div>
			<Button href="/onboarding" variant="outline" size="sm" class="shrink-0 gap-1.5">
				<Sparkles class="size-3.5" />
				<span>{onboardingState.completed ? 'Update' : 'Start setup'}</span>
			</Button>
		</CardHeader>
		<CardContent class="space-y-4">
			<div class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
				<div class="rounded-lg border bg-muted/20 p-3">
					<p class="text-xs text-muted-foreground">Name</p>
					<p class="mt-0.5 font-medium">{onboardingState.firstName || 'Not set'}</p>
				</div>
				<div class="rounded-lg border bg-muted/20 p-3">
					<p class="text-xs text-muted-foreground">Role</p>
					<p class="mt-0.5 font-medium">
						{onboardingState.role ? roleLabel(onboardingState.role) : 'Not selected'}
					</p>
				</div>
				<div class="rounded-lg border bg-muted/20 p-3">
					<p class="text-xs text-muted-foreground">Language</p>
					<p class="mt-0.5 font-medium">{languageLabel(onboardingState.language)}</p>
				</div>
			</div>

			{#if onboardingState.purposes.length > 0}
				<div class="space-y-2">
					<p class="text-xs font-medium text-muted-foreground">Use cases</p>
					<div class="flex flex-wrap gap-1.5">
						{#each onboardingState.purposes as purpose}
							<Badge variant="secondary">{purposeLabel(purpose)}</Badge>
						{/each}
					</div>
				</div>
			{/if}

			<Separator />

			<Field.Field orientation="horizontal" class="items-center justify-between gap-4">
				<Field.Content>
					<Field.Label for="settings-updates" class="cursor-pointer font-medium">
						Product updates
					</Field.Label>
					<Field.Description class="text-xs">
						Receive emails about new voices, models, and features.
					</Field.Description>
				</Field.Content>
				<Switch
					id="settings-updates"
					checked={onboardingState.updates}
					onCheckedChange={(checked) => saveOnboarding({ updates: checked })}
				/>
			</Field.Field>
		</CardContent>
	</Card>

	<AppearanceSettings />
</section>
