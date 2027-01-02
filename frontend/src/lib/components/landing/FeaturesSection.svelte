<script lang="ts">
	import TalkingbirdsMark from '#lib/components/landing/TalkingbirdsMark.svelte';
	import { player, toggleSpeech } from '#lib/speech.svelte';

	const sampleText = 'Every story has a voice. This one is yours.';
	const limit = 5000;
	const features = [
		{ title: 'Text to speech', copy: 'Turn articles, notes, and scripts into audio.', paths: ['M2 10v3', 'M6 6v11', 'M10 3v18', 'M14 8v7', 'M18 5v13', 'M22 10v3'] },
		{ title: 'Voice cloning', copy: 'Make a voice that sounds like you.', paths: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M8 14s1.5 2 4 2 4-2 4-2', 'M9 9h.01', 'M15 9h.01'] },
		{ title: 'Voice library', copy: 'Find a voice with the right character.', paths: ['M4 5h16v14H4z', 'M8 9h.01', 'M12 9h.01', 'M16 9h.01', 'M8 13h.01', 'M12 13h.01'] },
		{ title: 'Bangla + English', copy: 'Create speech in the languages you use.', paths: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M2 12h20', 'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'] }
	];
	const playing = $derived(player.active === 'studio');
</script>

<section class="features-section" id="features" aria-labelledby="features-title">
	<div class="container features-grid">
		<div class="feature-copy">
			<span class="mini-heading">Your creative studio</span>
			<h2 id="features-title">A little more feeling in every line.</h2>
			<p>Start with your words. Choose a voice, give it a listen, and make something people want to hear.</p>
			<div class="feature-bullets">
				{#each features as feature}
					<div class="bullet-item">
						<div class="bullet-icon" aria-hidden="true">
							<svg viewBox="0 0 24 24">{#each feature.paths as d}<path {d} />{/each}</svg>
						</div>
						<div><h3>{feature.title}</h3><p>{feature.copy}</p></div>
					</div>
				{/each}
			</div>
			<a href="/studio" class="primary-cta small-cta">
				<span>Open the studio</span>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7" /></svg>
			</a>
		</div>

		<div class="studio-panel" aria-label="Preview of the TalkingBirds text to speech studio">
			<aside class="studio-sidebar">
				<div class="studio-brand"><TalkingbirdsMark size={28} /><span>TalkingBirds</span></div>
				<nav aria-label="Studio preview">
					<div class="studio-link active"><span class="nav-signal"></span>Studio</div>
					<div class="studio-link"><span class="nav-signal"></span>Voices</div>
					<div class="studio-link"><span class="nav-signal"></span>History</div>
				</nav>
				<div class="sidebar-footer"><span>Made for your next idea.</span></div>
			</aside>

			<div class="studio-content">
				<div class="studio-header"><span class="eyebrow">A quiet place to create</span><h3>Text to speech</h3><p>Start with a line. Hear where it takes you.</p></div>
				<div class="text-box"><p>{sampleText}</p><span>{sampleText.length} / {limit}</span></div>
				<div class="studio-controls">
					<div class="selector-group">
						<div class="selector"><span class="selector-dot"></span><span>English</span><span aria-hidden="true">⌄</span></div>
						<div class="selector"><span class="selector-avatar">P</span><span>Pip · Friendly</span><span aria-hidden="true">⌄</span></div>
					</div>
					<button type="button" class="generate-button" onclick={() => toggleSpeech('studio', sampleText, { lang: 'en-US' })}>
						{playing ? 'Stop preview' : 'Listen to a preview'}
					</button>
				</div>
				<div class="mini-player">
					<button type="button" class="mini-play" aria-label={playing ? 'Stop studio preview' : 'Play studio preview'} aria-pressed={playing} onclick={() => toggleSpeech('studio', sampleText, { lang: 'en-US' })}>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							{#if playing}<path d="M6 5h4v14H6zM14 5h4v14h-4z" />{:else}<path d="M8 5v14l11-7z" />{/if}
						</svg>
					</button>
					<div class="mini-wave" aria-hidden="true">{#each [8, 14, 18, 10, 15, 19, 12, 16] as height}<span style={`height:${height}px`}></span>{/each}</div>
					<span class="mini-time">PREVIEW</span>
				</div>
			</div>
		</div>
	</div>
</section>
