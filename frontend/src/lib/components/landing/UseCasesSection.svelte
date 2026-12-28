<script lang="ts">
	const useCases = [
		{ title: 'Stories worth hearing', copy: 'Give a voice to fiction, scripts, and the ideas in between.', label: '01', tone: 'case-ink', href: '/studio' },
		{ title: 'A softer way to learn', copy: 'Listen to notes and long reads while you move through your day.', label: '02', tone: 'case-sand', href: '/studio' },
		{ title: 'Make room for ideas', copy: 'Build clear voiceovers for the work you want people to remember.', label: '03', tone: 'case-lilac', href: '/studio' },
		{ title: 'A voice of your own', copy: 'Explore expressive characters and find a tone that feels right.', label: '04', tone: 'case-sky', href: '/voices' }
	];
</script>

<section class="use-cases" id="use-cases" aria-labelledby="use-cases-title">
	<div class="container use-cases-inner">
		<div class="section-intro">
			<span class="mini-heading">Made for the words you care about</span>
			<h2 id="use-cases-title">One voice can take you anywhere.</h2>
			<p>From the small things you make for yourself to the stories you share with the world.</p>
		</div>
		<div class="use-case-grid">
			{#each useCases as item}
				<a class={`use-case-card ${item.tone}`} href={item.href}>
					<span class="case-index">{item.label}</span>
					<span class="case-mark" aria-hidden="true">
						<svg viewBox="0 0 48 48"><path d="M8 24h4m4-8v16m8-24v32m8-24v16m8-8h4" /></svg>
					</span>
					<h3>{item.title}</h3>
					<p>{item.copy}</p>
					<span class="arrow-bubble" aria-hidden="true">
						<svg viewBox="0 0 24 24"><path d="M5 12h14M13 5l7 7-7 7" /></svg>
					</span>
				</a>
			{/each}
		</div>
	</div>
</section>
