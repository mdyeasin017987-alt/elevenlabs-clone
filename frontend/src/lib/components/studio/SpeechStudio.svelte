<script lang="ts">
	import {
		ChevronDown,
		Globe,
		Play,
		PlusCircle,
		SlidersHorizontal,
	} from '@lucide/svelte';
	import { onDestroy, onMount } from 'svelte';
	import posthog from 'posthog-js';
	import { Button } from '#lib/components/ui';
	import { languages, voiceByName, voices } from '#lib/data/dashboard';
	import { createTtsGeneration, getTtsGeneration, getTtsGenerationFile } from '#lib/api/tts';
	import type { TtsGeneration } from '#lib/types/tts';
	import { listVoiceClones } from '#lib/api/cloning';
	import type { VoiceClone } from '#lib/types/voice';

	const maxCharacters = 2000;
	const supportedLanguages = ['bn-BD', 'en-US', 'en-GB'];
	const pollIntervalMs = 2000;
	const pollLimitMs = 12 * 60_000;
	let destroyed = false;

	let { selectedVoice = $bindable('Ayesha') }: { selectedVoice?: string } = $props();

	let text = $state('');
	let language = $state<string>(voiceByName(selectedVoice).lang);
	let message = $state('');
	let pickingVoice = $state(false);
	let textarea = $state<HTMLTextAreaElement | null>(null);
	let generating = $state(false);
	let audioUrl = $state('');

	let clones = $state<VoiceClone[]>([]);
	let clone = $state<VoiceClone | null>(null);

	const voice = $derived(
		clone ? { name: clone.name, style: 'Cloned', detail: 'Your voice' } : voiceByName(selectedVoice)
	);

	onMount(async () => {
		const result = await listVoiceClones({ mockSessionHint: true });
		if (result.ok) clones = result.data.filter((item) => item.status === 'ready');
	});

	function chooseClone(item: VoiceClone) {
		clone = item;
		language = item.languageCode;
		pickingVoice = false;
	}
	const modelId = 'maya3';

	/** Asks the backend for the status until the generation is no longer queued or processing. */
	async function waitForGeneration(first: TtsGeneration): Promise<TtsGeneration | null> {
		let generation = first;
		let failures = 0;
		const deadline = Date.now() + pollLimitMs;

		while (generation.status === 'queued' || generation.status === 'processing') {
			if (Date.now() > deadline) {
				message = 'This is taking longer than expected. Please check History later.';
				return null;
			}

			await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
			if (destroyed) return null;

			const next = await getTtsGeneration(generation.id);
			if (next.ok) {
				generation = next.data;
				failures = 0;
			} else if (++failures >= 3) {
				message = next.error.message;
				return null;
			}
		}

		return generation;
	}

	function track(event: string, properties: Record<string, unknown>) {
		if (posthog.__loaded) posthog.capture(event, properties);
	}

	async function generate() {
		if (!text.trim() || generating) return;
		generating = true;
		message = '';
		const outputFormat = 'wav';
		const details = {
			voice: voice.name,
			model_id: modelId,
			language_code: language,
			output_format: outputFormat,
			character_count: text.trim().length
		};

		const result = await createTtsGeneration(
			{
				text: text.trim(),
				voiceId: clone?.id ?? `voice-${selectedVoice.toLowerCase()}`,
				modelId,
				languageCode: language,
				outputFormat,
				title: voice.name,
				idempotencyKey: crypto.randomUUID()
			},
			{ timeoutMs: 600_000, mockSessionHint: true }
		);

		if (!result.ok) {
			message = result.error.message;
			track('speech_generation_failed', { ...details, stage: 'create' });
			generating = false;
			return;
		}

		const generation = await waitForGeneration(result.data);
		if (!generation) {
			track('speech_generation_failed', { ...details, stage: 'poll' });
			generating = false;
			return;
		}

		if (generation.status !== 'completed' || !generation.audio) {
			message = generation.error?.message ?? 'The speech generation did not complete.';
			track('speech_generation_failed', { ...details, stage: 'generation', status: generation.status });
			generating = false;
			return;
		}

		let nextAudioUrl = generation.audio.url;
		if (!nextAudioUrl.startsWith('data:')) {
			const file = await getTtsGenerationFile(generation.id, { timeoutMs: 600_000 });
			if (!file.ok) {
				message = file.error.message;
				track('speech_generation_failed', { ...details, stage: 'fetch_audio' });
				generating = false;
				return;
			}
			nextAudioUrl = URL.createObjectURL(file.data);
		}

		if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
		audioUrl = nextAudioUrl;
		track('speech_generated', details);
		generating = false;
	}

	function addSpeaker() {
		const separator = text && !text.endsWith('\n\n') ? (text.endsWith('\n') ? '\n' : '\n\n') : '';
		text = (text + separator).slice(0, maxCharacters);
		textarea?.focus();
	}

	function chooseVoice(name: string) {
		if (name !== selectedVoice) track('studio_voice_changed', { from_voice: selectedVoice, to_voice: name });
		selectedVoice = name;
		clone = null;
		language = voiceByName(name).lang;
		pickingVoice = false;
	}

	onDestroy(() => {
		destroyed = true;
		if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
	});
</script>

<div id="studio" class="space-y-3">
	<div class="overflow-visible rounded-3xl border bg-card p-3 text-card-foreground shadow-sm sm:p-4">
		<!-- Voice header -->
		<div class="relative flex items-center justify-between gap-3 pb-3">
			<div class="flex min-w-0 items-center gap-3">
				<div
					class="grid size-7 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-foreground/80 text-lg font-bold text-white"
					aria-hidden="true"
				>
					{voice.name.charAt(0)}
				</div>
				<div class="min-w-0">
					<p class="truncate text-[0.9rem] font-semibold">{voice.name}</p>
					<p class="truncate text-[0.66rem] text-muted-foreground">{voice.style} voice · {voice.detail}</p>
				</div>
			</div>

			<Button
				variant="outline"
				class="h-10 shrink-0 gap-2 rounded-full px-4"
				aria-expanded={pickingVoice}
				aria-haspopup="listbox"
				onclick={() => (pickingVoice = !pickingVoice)}
			>
				<SlidersHorizontal />
				Change Voice
			</Button>

			{#if pickingVoice}
				<ul
					role="listbox"
					aria-label="Choose a voice"
					class="absolute top-full right-0 z-20 mt-1 max-h-72 w-64 overflow-y-auto rounded-2xl border bg-popover p-1 text-popover-foreground shadow-lg"
				>
					{#each voices as item}
						<li role="option" aria-selected={!clone && item.name === selectedVoice}>
							<button
								type="button"
								class="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted {item.name === selectedVoice ? 'bg-muted font-semibold' : ''}"
								onclick={() => chooseVoice(item.name)}
							>
								<span>{item.name}</span>
								<span class="text-xs text-muted-foreground">{item.style}</span>
							</button>
						</li>
					{/each}
					{#each clones as item (item.id)}
						<li role="option" aria-selected={clone?.id === item.id}>
							<button
								type="button"
								class="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted {clone?.id === item.id ? 'bg-muted font-semibold' : ''}"
								onclick={() => chooseClone(item)}
							>
								<span>{item.name}</span>
								<span class="text-xs text-muted-foreground">Cloned</span>
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		<!-- Text box -->
		<div class="rounded-2xl border bg-background/60 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
			<label for="speech-text" class="sr-only">Text to convert</label>
			<textarea
				id="speech-text"
				bind:this={textarea}
				bind:value={text}
				maxlength={maxCharacters}
				placeholder="Type your text here..."
				class="block h-56 w-full resize-none overflow-y-auto bg-transparent px-4 pt-3 text-base leading-snug outline-none placeholder:text-muted-foreground sm:text-lg"
			></textarea>
			<div class="flex items-center justify-between px-4 pb-2.5 text-sm text-muted-foreground">
				<button type="button" class="inline-flex items-center gap-1.5 hover:text-foreground" onclick={addSpeaker}>
					<PlusCircle class="size-4" /> Add new speaker
				</button>
				<span class="text-xs">{text.length.toLocaleString()}/{maxCharacters.toLocaleString()}</span>
			</div>
		</div>

		<!-- Controls -->
		<div class="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-[auto_1fr]">
			<label class="relative flex h-11 items-center rounded-full border bg-background pl-3.5 pr-8 text-sm font-medium">
				<Globe class="size-4 shrink-0" aria-hidden="true" />
				<span class="sr-only">Language</span>
				<select bind:value={language} class="w-full min-w-0 cursor-pointer appearance-none bg-transparent pl-2 outline-none">
					{#each languages.filter((item) => supportedLanguages.includes(item.value)) as item}
						<option value={item.value}>{item.label.split(' (')[0]}</option>
					{/each}
				</select>
				<ChevronDown class="pointer-events-none absolute right-3 size-4 text-muted-foreground" />
			</label>

			<Button
				size="lg"
				class="col-span-2 h-11 gap-2 rounded-full bg-foreground px-6 text-background hover:bg-foreground/85 sm:col-span-1"
				disabled={!text.trim() || text.length > maxCharacters || generating}
				onclick={generate}
			>
				<Play class="fill-current" /> {generating ? 'Generating...' : 'Generate Voice'}
			</Button>
		</div>

		{#if message}
			<p class="mt-2 text-sm font-medium text-destructive" role="status">{message}</p>
		{/if}
	</div>

	{#if audioUrl}
		<div class="space-y-3 rounded-3xl border bg-card p-4 text-card-foreground shadow-sm">
			<audio class="w-full" controls src={audioUrl}>Your browser does not support audio playback.</audio>
			<a
				class="text-sm font-medium underline underline-offset-4"
				href={audioUrl}
				onclick={() => track('generated_audio_downloaded', { voice: voice.name, model_id: modelId, output_format: modelId === 'maya3' ? 'wav' : 'mp3' })}
				download={`talkingbirds-${voice.name.toLowerCase()}.${modelId === 'maya3' ? 'wav' : 'mp3'}`}
			>
				Download audio
			</a>
		</div>
	{/if}
</div>
