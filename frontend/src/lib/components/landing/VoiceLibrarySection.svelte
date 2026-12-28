<script lang="ts">
	import { player, toggleSpeech } from '#lib/speech.svelte';
	import VoiceBird from '#lib/components/landing/VoiceBird.svelte';

	const voices = [
		{ name: 'Pip', meta: 'Friendly · Warm', type: 'GENTLE', color: '#edb76b', sample: 'Hey there! Let your story find its voice with a little warmth.' },
		{ name: 'Rio', meta: 'Upbeat · Crisp', type: 'BRIGHT', color: '#6f9da4', sample: 'Good morning! Make every line sound clear and full of life.' },
		{ name: 'Sunny', meta: 'Playful · Expressive', type: 'PLAYFUL', color: '#d58a70', sample: 'A little wonder can turn an ordinary story into something special.' },
		{ name: 'Ollie', meta: 'Calm · Focused', type: 'CALM', color: '#8b88b2', sample: 'Take a breath and settle into the words, one line at a time.' }
	];
</script>

<section class="voice-library" id="voices" aria-labelledby="voices-title">
	<div class="container">
		<div class="section-header">
			<div>
				<span class="mini-heading">Meet the flock</span>
				<h2 id="voices-title">A voice for every kind of story.</h2>
				<p>Get to know a few of our characters. Pick one to hear a quick browser preview.</p>
			</div>
			<a href="/voices" class="text-link">Explore the voice library <span aria-hidden="true">↗</span></a>
		</div>
		<div class="voice-grid" id="voice-grid">
			{#each voices as voice}
				<article class="voice-card-item">
					<div class="voice-image-wrap" style={`--bird-color: ${voice.color}`}>
						<span class="voice-card-orbit" aria-hidden="true"></span>
						<VoiceBird color={voice.color} />
						<button
							type="button"
							class="voice-play"
							aria-label={player.active === `voice-${voice.name}` ? `Stop ${voice.name} preview` : `Listen to ${voice.name}`}
							aria-pressed={player.active === `voice-${voice.name}`}
							onclick={() => toggleSpeech(`voice-${voice.name}`, voice.sample, { lang: 'en-US' })}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true">
								{#if player.active === `voice-${voice.name}`}<path d="M6 5h4v14H6zM14 5h4v14h-4z" />{:else}<path d="M8 5v14l11-7z" />{/if}
							</svg>
						</button>
					</div>
					<div class="voice-meta-row">
						<div><h3>{voice.name}</h3><p>{voice.meta}</p></div>
						<span class="voice-type">{voice.type}</span>
					</div>
				</article>
			{/each}
		</div>
	</div>
</section>
