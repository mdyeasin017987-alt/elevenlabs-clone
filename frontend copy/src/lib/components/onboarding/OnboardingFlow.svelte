<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		ArrowLeft,
		ArrowRight,
		Check,
		Moon,
		Sparkles,
		Sun
	} from '@lucide/svelte';
	import { onMount } from 'svelte';
	import posthog from 'posthog-js';
	import { toggleMode } from 'mode-watcher';
	import {
		Badge,
		BrandMark,
		Button,
		Card,
		CardContent,
		CardFooter,
		Input,
		Progress,
		Separator
	} from '#lib/components/ui';
	import { Checkbox } from '#lib/components/ui/checkbox';
	import * as Field from '#lib/components/ui/field';
	import * as RadioGroup from '#lib/components/ui/radio-group';
	import * as Select from '#lib/components/ui/select';
	import { Switch } from '#lib/components/ui/switch';
	import {
		languageLabel,
		loadOnboarding,
		ONBOARDING_LANGUAGES,
		onboardingState,
		PURPOSES,
		purposeLabel,
		recommendedAction,
		REFERRAL_SOURCES,
		ROLES,
		roleLabel,
		saveOnboarding,
		skipOnboarding,
		type PurposeId,
		type RoleId
	} from '#lib/onboarding.svelte';
	import { loadPalette } from '#lib/theme.svelte';

	type Step = 1 | 2 | 3 | 4 | 5;

	let step = $state<Step>(1);
	let firstName = $state('');
	let source = $state('');
	let role = $state<RoleId | ''>('');
	let selectedPurposes = $state<PurposeId[]>([]);
	let otherPurposeNote = $state('');
	let language = $state('en-US');
	let updates = $state(true);

	let attemptedStep = $state<Step | null>(null);

	onMount(() => {
		loadPalette();
		loadOnboarding();
		firstName = onboardingState.firstName;
		source = onboardingState.source;
		role = onboardingState.role;
		selectedPurposes = [...onboardingState.purposes];
		otherPurposeNote = onboardingState.otherPurposeNote;
		language = onboardingState.language || 'en-US';
		updates = onboardingState.updates;
	});

	const trimmedName = $derived(firstName.trim());
	const nameError = $derived(
		attemptedStep === 1 && !trimmedName
			? 'Please enter your first name so we can personalize your workspace.'
			: ''
	);
	const roleError = $derived(
		attemptedStep === 2 && !role ? 'Please select the option that best describes you.' : ''
	);
	const purposeError = $derived(
		attemptedStep === 3 && selectedPurposes.length === 0
			? 'Choose at least one option so we can tailor your workspace.'
			: ''
	);

	const progressValue = $derived(
		step === 1 ? 25 : step === 2 ? 50 : step === 3 ? 75 : 100
	);

	const selectedLanguageLabel = $derived(languageLabel(language));
	const recommended = $derived(recommendedAction(selectedPurposes));

	function persistDraft(completed = false) {
		saveOnboarding({
			firstName: trimmedName,
			source,
			role,
			purposes: [...selectedPurposes],
			otherPurposeNote: otherPurposeNote.trim(),
			language,
			updates,
			completed,
			skipped: false
		});
	}

	function track(event: string, properties: Record<string, unknown>) {
		if (posthog.__loaded) posthog.capture(event, properties);
	}

	function togglePurpose(id: PurposeId) {
		if (selectedPurposes.includes(id)) {
			selectedPurposes = selectedPurposes.filter((item) => item !== id);
		} else {
			selectedPurposes = [...selectedPurposes, id];
		}
		if (attemptedStep === 3 && selectedPurposes.length > 0) {
			attemptedStep = null;
		}
	}

	function handleContinue(event?: SubmitEvent) {
		event?.preventDefault();

		if (step === 1) {
			if (!trimmedName) {
				attemptedStep = 1;
				return;
			}
			attemptedStep = null;
			persistDraft(false);
			track('onboarding_step_completed', { step: 1, referral_source: source || null });
			step = 2;
			return;
		}

		if (step === 2) {
			if (!role) {
				attemptedStep = 2;
				return;
			}
			attemptedStep = null;
			persistDraft(false);
			track('onboarding_step_completed', { step: 2, role });
			step = 3;
			return;
		}

		if (step === 3) {
			if (selectedPurposes.length === 0) {
				attemptedStep = 3;
				return;
			}
			attemptedStep = null;
			persistDraft(false);
			track('onboarding_step_completed', { step: 3, purposes: [...selectedPurposes] });
			step = 4;
			return;
		}

		if (step === 4) {
			completeSetup();
		}
	}

	function prevStep() {
		attemptedStep = null;
		if (step > 1 && step < 5) {
			step = (step - 1) as Step;
		}
	}

	function completeSetup() {
		attemptedStep = null;
		persistDraft(true);
		track('onboarding_completed', {
			role,
			purposes: [...selectedPurposes],
			language,
			referral_source: source || null,
			product_updates_opt_in: updates
		});
		step = 5;
	}

	function handleSkip() {
		track('onboarding_skipped', { step });
		skipOnboarding();
		goto('/home');
	}

	function finishAndNavigate(href: string) {
		persistDraft(true);
		goto(href);
	}
</script>

<div
	class="relative flex min-h-svh w-full flex-col items-center justify-center overflow-hidden bg-muted/40 sm:p-6 md:p-10 dark:bg-background"
>
	<!-- Subtle ambient ElevenLabs-style background glow on larger viewports -->
	<div class="pointer-events-none fixed inset-0 hidden overflow-hidden sm:block" aria-hidden="true">
		<div
			class="absolute -top-32 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-brand/8 blur-3xl dark:bg-brand/12"
		></div>
		<div
			class="absolute -bottom-32 left-1/3 h-80 w-[34rem] rounded-full bg-primary/5 blur-3xl dark:bg-primary/8"
		></div>
	</div>

	<Card
		class="relative z-10 flex w-full flex-1 flex-col gap-0 rounded-none border-0 bg-card p-0 shadow-none ring-0 sm:min-h-[610px] sm:max-w-[700px] sm:flex-none sm:rounded-2xl sm:shadow-xl sm:ring-1 sm:ring-border/70"
	>
		{#if step === 5}
			<CardContent
				class="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center sm:px-10 sm:py-14"
			>
				<div class="relative mb-6 flex size-20 items-center justify-center">
					<span
						class="relative flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md"
					>
						<Check class="size-7 stroke-[2.5]" />
					</span>
				</div>

				<Badge variant="secondary" class="mb-3 gap-1.5 px-3 py-1">
					<Sparkles class="size-3.5" />
					Workspace ready
				</Badge>

				<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">
					You're all set{trimmedName ? `, ${trimmedName}` : ''}!
				</h1>
				<p class="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
					Welcome to TalkingBirds. Your personalized voice workspace is ready—start generating speech or
					cloning voices in seconds.
				</p>

				{#if role || selectedPurposes.length > 0 || language}
					<div class="mt-6 flex max-w-lg flex-wrap items-center justify-center gap-2">
						{#if role}
							<Badge variant="outline" class="px-2.5 py-1">{roleLabel(role)}</Badge>
						{/if}
						<Badge variant="outline" class="px-2.5 py-1">{selectedLanguageLabel}</Badge>
						{#each selectedPurposes.slice(0, 3) as purpose}
							<Badge variant="secondary" class="px-2.5 py-1">{purposeLabel(purpose)}</Badge>
						{/each}
						{#if selectedPurposes.length > 3}
							<Badge variant="secondary" class="px-2.5 py-1">
								+{selectedPurposes.length - 3} more
							</Badge>
						{/if}
					</div>
				{/if}

				<div class="mt-8 flex w-full max-w-sm flex-col gap-3 sm:flex-row sm:justify-center">
					<Button
						type="button"
						size="lg"
						class="h-11 flex-1 gap-2 px-6"
						onclick={() => finishAndNavigate('/home')}
					>
						Go to Dashboard
						<ArrowRight class="size-4" />
					</Button>
					<Button
						type="button"
						variant="outline"
						size="lg"
						class="h-11 flex-1 gap-2 px-5"
						onclick={() => finishAndNavigate(recommended.href)}
					>
						{recommended.cta}
					</Button>
				</div>
			</CardContent>
		{:else}
			<!-- Header: brand + controls -->
			<div class="flex items-center justify-between px-5 pt-6 sm:px-8 sm:pt-8">
				<a
					href="/"
					class="inline-flex items-center gap-2.5 rounded-lg py-1 pr-2 text-foreground transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					aria-label="TalkingBirds home"
				>
					<BrandMark compact />
					<span class="text-lg font-bold tracking-tight">TalkingBirds</span>
				</a>

				<div class="flex items-center gap-1">
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						aria-label="Toggle color mode"
						onclick={() => toggleMode()}
					>
						<Sun class="size-4 dark:hidden" />
						<Moon class="hidden size-4 dark:block" />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						class="text-muted-foreground hover:text-foreground"
						onclick={handleSkip}
					>
						Skip
					</Button>
				</div>
			</div>

			<!-- Progress bar -->
			<div class="flex items-center gap-3 px-5 pt-5 pb-2 sm:px-8 sm:pt-6">
				<Progress
					value={progressValue}
					max={100}
					aria-label="Onboarding progress"
					class="h-1.5 flex-1"
				/>
				<Badge
					variant={step === 4 ? 'secondary' : 'outline'}
					class="shrink-0 tabular-nums"
				>
					{step === 4 ? 'Optional' : `${step} / 3`}
				</Badge>
			</div>

			<!-- Form body -->
			<form class="flex flex-1 flex-col" onsubmit={handleContinue} novalidate>
				<CardContent class="flex-1 px-5 pt-5 pb-6 sm:px-8 sm:pt-6">
					{#if step === 1}
						<div class="space-y-6 animate-in fade-in slide-in-from-bottom-1 duration-200">
							<div class="space-y-1.5">
								<h1 class="text-2xl font-bold tracking-tight sm:text-[1.75rem]">
									Welcome to TalkingBirds
								</h1>
								<p class="text-sm leading-relaxed text-muted-foreground">
									Let's get started with a few simple details to personalize your experience.
								</p>
							</div>

							<Field.Group class="gap-5">
								<Field.Field data-invalid={nameError ? true : undefined}>
									<Field.Label for="onboarding-first-name">First name</Field.Label>
									<Input
										id="onboarding-first-name"
										name="firstName"
										type="text"
										autocomplete="given-name"
										placeholder="Enter your name..."
										class="h-10 text-sm"
										aria-invalid={Boolean(nameError)}
										bind:value={firstName}
									/>
									<Field.Description>
										We'll use this to greet you and personalize your workspace.
									</Field.Description>
									{#if nameError}
										<Field.Error>{nameError}</Field.Error>
									{/if}
								</Field.Field>

								<Field.Field>
									<Field.Label for="onboarding-source">
										How did you hear about TalkingBirds?
									</Field.Label>
									<Select.Root type="single" bind:value={source}>
										<Select.Trigger id="onboarding-source" class="h-10 w-full">
											<span class={source ? 'text-foreground' : 'text-muted-foreground'}>
												{source || 'Select an option'}
											</span>
										</Select.Trigger>
										<Select.Content>
											<Select.Group>
												{#each REFERRAL_SOURCES as option}
													<Select.Item value={option} label={option} />
												{/each}
											</Select.Group>
										</Select.Content>
									</Select.Root>
								</Field.Field>
							</Field.Group>
						</div>
					{:else if step === 2}
						<div class="space-y-6 animate-in fade-in slide-in-from-bottom-1 duration-200">
							<div class="space-y-1.5">
								<h1 class="text-2xl font-bold tracking-tight sm:text-[1.75rem]">Who are you?</h1>
								<p class="text-sm leading-relaxed text-muted-foreground">
									Select the option that best describes you.
								</p>
							</div>

							<Field.Set>
								<RadioGroup.Root
									bind:value={role}
									aria-label="Your role"
									class="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
									onValueChange={() => {
										if (attemptedStep === 2) attemptedStep = null;
									}}
								>
									{#each ROLES as item}
										{@const selected = role === item.id}
										<Field.Label for="role-{item.id}" class="cursor-pointer">
											<Field.Field
												orientation="horizontal"
												class="min-h-[62px] items-center gap-3 p-3 transition-colors {selected
													? 'border-primary/50 bg-primary/5 dark:bg-primary/10'
													: ''}"
											>
												<span
													class="flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors {selected
														? 'border-primary/30 bg-primary text-primary-foreground'
														: 'border-border bg-muted/60 text-foreground'}"
													aria-hidden="true"
												>
													<item.icon class="size-4" />
												</span>
												<Field.Content class="min-w-0">
													<Field.Title class="truncate text-[13px] font-semibold">
														{item.title}
													</Field.Title>
													<Field.Description class="truncate text-xs">
														{item.subtitle}
													</Field.Description>
												</Field.Content>
												<RadioGroup.Item value={item.id} id="role-{item.id}" />
											</Field.Field>
										</Field.Label>
									{/each}
								</RadioGroup.Root>
								{#if roleError}
									<Field.Error>{roleError}</Field.Error>
								{/if}
							</Field.Set>
						</div>
					{:else if step === 3}
						<div class="space-y-6 animate-in fade-in slide-in-from-bottom-1 duration-200">
							<div class="flex flex-wrap items-end justify-between gap-2">
								<div class="space-y-1.5">
									<h1 class="text-2xl font-bold tracking-tight sm:text-[1.75rem]">
										What will you use TalkingBirds for?
									</h1>
									<p class="text-sm leading-relaxed text-muted-foreground">
										Choose one or more options.
									</p>
								</div>
								{#if selectedPurposes.length > 0}
									<Badge variant="secondary" class="tabular-nums">
										{selectedPurposes.length} selected
									</Badge>
								{/if}
							</div>

							<Field.Set>
								<div
									class="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
									role="group"
									aria-label="TalkingBirds use cases"
								>
									{#each PURPOSES as item}
										{@const selected = selectedPurposes.includes(item.id)}
										<Field.Label for="purpose-{item.id}" class="cursor-pointer">
											<Field.Field
												orientation="horizontal"
												class="min-h-[62px] items-center gap-3 p-3 transition-colors {selected
													? 'border-primary/50 bg-primary/5 dark:bg-primary/10'
													: ''}"
											>
												<span
													class="flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors {selected
														? 'border-primary/30 bg-primary text-primary-foreground'
														: 'border-border bg-muted/60 text-foreground'}"
													aria-hidden="true"
												>
													<item.icon class="size-4" />
												</span>
												<Field.Content class="min-w-0">
													<Field.Title class="truncate text-[13px] font-semibold">
														{item.title}
													</Field.Title>
													<Field.Description class="truncate text-xs">
														{item.subtitle}
													</Field.Description>
												</Field.Content>
												<Checkbox
													id="purpose-{item.id}"
													checked={selected}
													onCheckedChange={() => togglePurpose(item.id)}
												/>
											</Field.Field>
										</Field.Label>
									{/each}
								</div>

								{#if selectedPurposes.includes('other')}
									<Field.Field class="pt-1 animate-in fade-in duration-150">
										<Field.Label for="onboarding-other-purpose">
											Tell us a bit more (optional)
										</Field.Label>
										<Input
											id="onboarding-other-purpose"
											type="text"
											placeholder="e.g., Interactive NPC dialogue, IVR greetings..."
											class="h-10 text-sm"
											bind:value={otherPurposeNote}
										/>
									</Field.Field>
								{/if}

								{#if purposeError}
									<Field.Error>{purposeError}</Field.Error>
								{/if}
							</Field.Set>
						</div>
					{:else if step === 4}
						<div class="space-y-6 animate-in fade-in slide-in-from-bottom-1 duration-200">
							<div class="space-y-1.5">
								<h1 class="text-2xl font-bold tracking-tight sm:text-[1.75rem]">
									Customize your experience
								</h1>
								<p class="text-sm leading-relaxed text-muted-foreground">
									This step is optional. You can change these settings anytime.
								</p>
							</div>

							<Field.Group class="gap-5">
								<Field.Field>
									<Field.Label for="onboarding-language">Preferred language</Field.Label>
									<Select.Root type="single" bind:value={language}>
										<Select.Trigger id="onboarding-language" class="h-10 w-full">
											<span>{selectedLanguageLabel}</span>
										</Select.Trigger>
										<Select.Content>
											<Select.Group>
												{#each ONBOARDING_LANGUAGES as lang}
													<Select.Item value={lang.value} label={lang.label} />
												{/each}
											</Select.Group>
										</Select.Content>
									</Select.Root>
									<Field.Description>
										Sets your default voice and studio language preference.
									</Field.Description>
								</Field.Field>

								<Separator />

								<Field.Field
									orientation="horizontal"
									class="items-center justify-between gap-4 rounded-xl border bg-muted/20 p-4"
								>
									<Field.Content>
										<Field.Label for="onboarding-updates" class="cursor-pointer font-semibold">
											Receive product updates
										</Field.Label>
										<Field.Description class="text-xs">
											Get the latest news, voice model releases, and tips from TalkingBirds.
										</Field.Description>
									</Field.Content>
									<Switch id="onboarding-updates" bind:checked={updates} />
								</Field.Field>
							</Field.Group>
						</div>
					{/if}
				</CardContent>

				<!-- Footer navigation -->
				<CardFooter
					class="mt-auto flex items-center justify-between gap-3 border-t bg-muted/20 px-5 py-4 sm:px-8 sm:py-5"
				>
					<Button
						type="button"
						variant="ghost"
						size="lg"
						class="h-10 gap-1.5 px-3"
						disabled={step === 1}
						onclick={prevStep}
					>
						<ArrowLeft class="size-4" />
						<span>Back</span>
					</Button>

					<div class="flex items-center gap-2">
						{#if step === 4}
							<Button
								type="button"
								variant="ghost"
								size="lg"
								class="hidden h-10 text-muted-foreground sm:inline-flex"
								onclick={completeSetup}
							>
								Skip step
							</Button>
						{/if}
						<Button type="submit" size="lg" class="h-10 min-w-[136px] gap-2 px-5">
							<span>{step === 4 ? 'Finish Setup' : 'Continue'}</span>
							<ArrowRight class="size-4" />
						</Button>
					</div>
				</CardFooter>
			</form>
		{/if}
	</Card>
</div>
