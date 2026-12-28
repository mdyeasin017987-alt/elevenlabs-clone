<script lang="ts">
	import { fade } from 'svelte/transition';
	import { player, stopSpeaking, toggleSpeech } from '#lib/speech.svelte';
	import VoiceBird from '#lib/components/landing/VoiceBird.svelte';

	const voices = [
		{
			name: 'Pip',
			style: 'Friendly',
			description: 'A little warmth in every word.',
			sample: 'Hey there! Give your next story a warm, natural voice.',
			color: '#edb76b'
		},
		{
			name: 'Rio',
			style: 'Upbeat',
			description: 'Bright, crisp, and full of energy.',
			sample: 'Good morning! Let’s turn your words into something worth hearing.',
			color: '#6f9da4'
		},
		{
			name: 'Sunny',
			style: 'Playful',
			description: 'Made for stories with a little sparkle.',
			sample: 'Every great story deserves a voice of its own.',
			color: '#d58a70'
		},
		{
			name: 'Ollie',
			style: 'Calm',
			description: 'Easy listening, from the first line.',
			sample: 'Take a breath and listen. Your story starts here.',
			color: '#8b88b2'
		}
	];
	const heroFeatures = [
		{ title: 'Write or paste', copy: 'Start with the words you have.' },
		{ title: 'Find your voice', copy: 'Choose a tone that fits.' },
		{ title: 'Listen and refine', copy: 'Hear it before you share.' }
	];
	const waveform = [8, 14, 21, 12, 24, 17, 29, 13, 23, 16, 28, 12, 20, 9, 17, 25, 13, 21, 11, 18, 8];
	let activeIndex = $state(0);
	const activeVoice = $derived(voices[activeIndex]);
	const previousVoice = $derived(voices[(activeIndex - 1 + voices.length) % voices.length]);
	const nextVoice = $derived(voices[(activeIndex + 1) % voices.length]);
	const playing = $derived(player.active === 'hero');

	function selectVoice(direction: number) {
		stopSpeaking();
		activeIndex = (activeIndex + direction + voices.length) % voices.length;
	}

	function previewVoice() {
		toggleSpeech('hero', activeVoice.sample, { lang: 'en-US', pitch: 1.04 });
	}
</script>

<section class="hero-section" id="home" aria-labelledby="hero-title">
	<div class="hero-glow" aria-hidden="true"></div>
	<div class="container hero-grid">
		<div class="hero-copy">
			<div class="badge-row"><span class="badge"><span class="badge-dot"></span>Speech with a little more soul</span></div>
			<h1 id="hero-title">Voices that<br /><span>sound human.</span></h1>
			<p>Turn your notes, scripts, and stories into natural speech with a voice that feels just right.</p>
			<div class="cta-row">
				<a href="/sign-up" class="primary-cta large">
					<span>Start creating</span>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7" /></svg>
				</a>
				<a href="#voices" class="secondary-cta large">
					<span>Meet the voices</span>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
				</a>
			</div>
			<div class="hero-note">
				<span class="hero-note-icon" aria-hidden="true">Aa</span>
				<span>From the first word to the final listen, your story stays yours.</span>
			</div>
		</div>

		<div class="hero-visual">
			<section class="voice-carousel" aria-label="Voice character carousel" aria-roledescription="carousel">
				<button
					type="button"
					class="voice-peek voice-peek-previous"
					aria-label={`Select previous voice: ${previousVoice.name}`}
					onclick={() => selectVoice(-1)}
				>
					<span class="peek-bird" style={`--bird-color: ${previousVoice.color}`}>
						<VoiceBird color={previousVoice.color} />
					</span>
					<span class="peek-arrow" aria-hidden="true">‹</span>
				</button>
				<div class="voice-stage">
					<div class="voice-orbit orbit-one" aria-hidden="true"></div>
					<div class="voice-orbit orbit-two" aria-hidden="true"></div>
					{#key activeVoice.name}
						<div class="voice-art-wrap" in:fade={{ duration: 180 }} out:fade={{ duration: 120 }}>
							<VoiceBird color={activeVoice.color} />
						</div>
					{/key}
					<span class="voice-spark spark-one" aria-hidden="true">✦</span>
					<span class="voice-spark spark-two" aria-hidden="true">✳</span>
					<div class="voice-label" aria-live="polite">
						<span>{activeVoice.style}</span>
						<strong>{activeVoice.name}</strong>
					</div>
				</div>
				<button
					type="button"
					class="voice-peek voice-peek-next"
					aria-label={`Select next voice: ${nextVoice.name}`}
					onclick={() => selectVoice(1)}
				>
					<span class="peek-bird" style={`--bird-color: ${nextVoice.color}`}>
						<VoiceBird color={nextVoice.color} />
					</span>
					<span class="peek-arrow" aria-hidden="true">›</span>
				</button>
			</section>

			<div class="hero-player">
				<div class="player-heading">
					<div>
						<span class="eyebrow">A voice for your words</span>
						<h2>{activeVoice.name} <span>·</span> {activeVoice.style}</h2>
					</div>
					<span class="sample-duration">VOICE PREVIEW</span>
				</div>
				<p class="voice-description">{activeVoice.description}</p>
				<div class="player-row">
					<button
						type="button"
						class="play-button"
						aria-label={playing ? 'Stop voice preview' : `Play ${activeVoice.name} voice preview`}
						aria-pressed={playing}
						onclick={previewVoice}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							{#if playing}<path d="M6 5h4v14H6zM14 5h4v14h-4z" />{:else}<path d="M8 5v14l11-7z" />{/if}
						</svg>
					</button>
					<div class="waveform" aria-hidden="true">
						{#each waveform as height}<span style={`--bar-height: ${height}px`}></span>{/each}
					</div>
					<span class="timecode">DEMO</span>
				</div>
			</div>
		</div>
	</div>

	<div class="container hero-feature-grid">
		{#each heroFeatures as feature, index}
			<div class="feature-chip">
				<span class="feature-index">0{index + 1}</span>
				<div><h3>{feature.title}</h3><p>{feature.copy}</p></div>
			</div>
		{/each}
	</div>
</section>
