<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { Button, Card } from '#lib/components/ui';
	import { createVoiceClone, deleteVoiceClone, listVoiceClones } from '#lib/api/cloning';
	import type { VoiceClone } from '#lib/types/voice';
	import { toWavFile } from '#lib/utils/wav';

	const field = 'w-full rounded-xl border bg-background px-3 py-2 text-sm';

	let clones = $state<VoiceClone[]>([]);
	let name = $state('');
	let languageCode = $state('bn-BD');
	let transcript = $state('');
	let consent = $state(false);
	let sample = $state<File | null>(null);
	let preview = $state('');
	let recorder = $state<MediaRecorder | null>(null);
	let busy = $state(false);
	let message = $state('');
	let stopTimer: ReturnType<typeof setTimeout> | undefined;

	async function load() {
		const result = await listVoiceClones({ mockSessionHint: true });
		if (result.ok) clones = result.data;
		else message = result.error.message;
	}

	function clearSample() {
		if (preview) URL.revokeObjectURL(preview);
		preview = '';
		sample = null;
	}

	async function useAudio(source: Blob) {
		clearSample();
		message = '';
		try {
			const { file, seconds } = await toWavFile(source);
			if (seconds < 3 || seconds > 10) {
				message = `The sample is ${seconds.toFixed(1)}s. It must be 3 to 10 seconds.`;
				return;
			}
			sample = file;
			preview = URL.createObjectURL(file);
		} catch {
			message = 'Could not read that audio file.';
		}
	}

	async function toggleRecording() {
		if (recorder) {
			recorder.stop();
			return;
		}
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
			const chunks: Blob[] = [];
			const next = new MediaRecorder(stream);
			next.ondataavailable = (event) => chunks.push(event.data);
			next.onstop = () => {
				clearTimeout(stopTimer);
				stream.getTracks().forEach((track) => track.stop());
				recorder = null;
				void useAudio(new Blob(chunks, { type: next.mimeType }));
			};
			next.start();
			recorder = next;
			stopTimer = setTimeout(() => next.state === 'recording' && next.stop(), 9500);
		} catch {
			message = 'Microphone access was not allowed.';
		}
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!sample || !consent || busy) return;
		busy = true;
		message = '';
		const result = await createVoiceClone(
			{ name, languageCode, transcript, consentConfirmed: consent, files: [sample] },
			{ mockSessionHint: true }
		);
		busy = false;
		if (result.ok) {
			name = transcript = '';
			consent = false;
			clearSample();
		} else message = result.error.message;
		await load();
	}

	async function remove(clone: VoiceClone) {
		if (!confirm(`Delete "${clone.name}"?`)) return;
		const result = await deleteVoiceClone(clone.id, { mockSessionHint: true });
		if (!result.ok) message = result.error.message;
		await load();
	}

	onMount(load);
	onDestroy(() => {
		clearTimeout(stopTimer);
		if (recorder?.state === 'recording') recorder.stop();
		clearSample();
	});
</script>

<svelte:head>
	<title>Voice Cloning - TalkingBirds</title>
</svelte:head>

<div class="space-y-4">
	<Card class="p-4">
		<form class="space-y-3" onsubmit={submit}>
			<input class={field} bind:value={name} placeholder="Voice name" aria-label="Voice name" maxlength="100" required />
			<select class={field} bind:value={languageCode} aria-label="Language">
				<option value="bn-BD">Bangla</option>
				<option value="en-US">English (US)</option>
				<option value="en-GB">English (UK)</option>
			</select>
			<div class="flex flex-wrap items-center gap-2">
				<Button type="button" variant="outline" onclick={toggleRecording}>
					{recorder ? 'Stop recording' : 'Record 3–10s'}
				</Button>
				<input
					type="file"
					accept="audio/*"
					aria-label="Upload audio sample"
					onchange={(event) => {
						const file = event.currentTarget.files?.[0];
						if (file) void useAudio(file);
					}}
				/>
			</div>
			{#if preview}<audio class="w-full" controls src={preview}></audio>{/if}
			<textarea class={field} bind:value={transcript} placeholder="Type exactly what is said in the sample" aria-label="Transcript" maxlength="5000" required></textarea>
			<label class="flex gap-2 text-sm">
				<input type="checkbox" bind:checked={consent} />
				This is my voice, or the speaker has given me permission to clone it.
			</label>
			<Button type="submit" disabled={busy || !sample || !consent || !name.trim() || !transcript.trim()}>
				{busy ? 'Cloning… (first run can take a few minutes)' : 'Clone voice'}
			</Button>
			{#if message}<p class="text-sm text-destructive" role="status">{message}</p>{/if}
		</form>
	</Card>

	{#each clones as clone (clone.id)}
		<Card class="flex-row items-center justify-between px-4 py-3">
			<div>
				<p class="font-semibold">{clone.name}</p>
				<p class="text-xs text-muted-foreground">{clone.languageCode} · {clone.status}</p>
			</div>
			<Button variant="outline" onclick={() => remove(clone)}>Delete</Button>
		</Card>
	{:else}
		<p class="text-sm text-muted-foreground">No cloned voices yet.</p>
	{/each}
</div>
