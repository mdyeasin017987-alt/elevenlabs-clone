<script lang="ts">
  import { onMount } from 'svelte';
  import { loadPlan, plan } from '#lib/plan.svelte';

  // 'loading' counts as guest so the button never renders empty.
  const loggedIn = $derived(plan.status !== 'loading' && plan.status !== 'guest');

  onMount(() => void loadPlan());
</script>

<div class="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
        <div class="lg:col-span-5 flex flex-col items-start gap-gutter-xl">
          <div class="flex flex-col gap-gutter-lg">
            <h1 class="font-display text-display-lg-mobile md:text-display-xl text-light-on-surface text-balance">Text to speech<br>in Bangla &amp; English.</h1>
            <p class="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">Generate audio from text with the models and voices available in TalkingBirds. Preview sample text in your browser, then find completed audio in History.</p>
          </div>
          <div class="flex flex-wrap items-center gap-gutter-lg pt-gutter-xs">
            <a href={loggedIn ? '/home' : '/sign-up'} class="inline-flex items-center justify-center apple-pill-btn inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary h-12 px-gutter-xl font-label text-label-lg hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">
              <span>{loggedIn ? 'Home' : 'Try free'}</span>
            </a>
            <a href="/voices" class="group inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-on-surface hover:text-light-on-surface-variant transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-full py-gutter-sm">
              <span>Browse voices</span>
              <span class="material-symbols-outlined text-title-lg transition-transform duration-state-change group-hover:translate-x-0.5" aria-hidden="true">chevron_right</span>
            </a>
          </div>
        </div>
        <div class="lg:col-span-7 flex flex-col items-center relative">
          <section aria-label="Browser voice sample carousel" aria-roledescription="carousel" class="carousel-stage relative w-full max-w-2xl flex flex-col items-center">
            <div class="relative z-10 w-full flex items-center justify-center gap-gutter-sm sm:gap-gutter-md">
              <button id="peek-prev-btn" type="button" aria-label="Select previous browser sample" class="bird-peek-btn hidden sm:flex items-center justify-center w-20 h-20 md:w-24 md:h-24 aspect-square shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-full">
                <img id="peek-prev-img" src="/talkingbirds/ollie.webp" alt="TalkingBirds mascot" class="w-full h-full object-contain aspect-square bird-peek-blur select-none">
              </button>
              <button id="carousel-prev" type="button" aria-label="Previous browser sample" class="liquid-glass-arrow inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full text-light-on-surface hover:scale-105 transition-transform duration-state-change ease-state-change active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">
                <span class="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <div aria-live="polite" class="relative flex flex-col items-center justify-center w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72 aspect-square shrink-0">
                <img id="active-bird-img" src="/talkingbirds/pip.webp" alt="TalkingBirds mascot" class="relative z-10 w-full h-full object-contain aspect-square bird-active-transition select-none">
              </div>
              <button id="carousel-next" type="button" aria-label="Next browser sample" class="liquid-glass-arrow inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full text-light-on-surface hover:scale-105 transition-transform duration-state-change ease-state-change active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">
                <span class="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
              <button id="peek-next-btn" type="button" aria-label="Select next browser sample" class="bird-peek-btn hidden sm:flex items-center justify-center w-20 h-20 md:w-24 md:h-24 aspect-square shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-full">
                <img id="peek-next-img" src="/talkingbirds/rio.webp" alt="TalkingBirds mascot" class="w-full h-full object-contain aspect-square bird-peek-blur select-none">
              </button>
            </div>
            <div class="relative z-20 -mt-2 w-full max-w-md">
              <article role="region" aria-label="Browser speech sample player" class="liquid-glass-player relative w-full rounded-xl px-gutter-md py-gutter-sm flex flex-col gap-gutter-sm">
                <div class="flex items-center justify-between gap-gutter-sm">
                  <div class="flex items-center gap-gutter-sm min-w-0">
                    <button id="player-toggle" type="button" aria-label="Play voice sample" class="apple-pill-btn inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">
                      <span id="player-icon" class="material-symbols-outlined text-title-lg" style="font-variation-settings: &#39;FILL&#39; 1;" aria-hidden="true">play_arrow</span>
                    </button>
                    <span id="voice-name" class="font-label text-label-sm text-light-on-surface truncate">Browser sample 1</span>
                  </div>
                  <div class="flex items-center gap-gutter-sm shrink-0">
                    <span id="player-time" class="font-mono text-mono-sm text-light-on-surface-variant">Browser preview</span>
                    <button id="speed-toggle" type="button" aria-label="Playback speed" class="rounded-full bg-light-surface-container-low/80 border border-light-outline-variant/60 px-gutter-sm py-gutter-xs font-mono text-mono-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change tabular-nums">
                      <span>1.0x</span>
                    </button>
                  </div>
                </div>
                <p id="bird-transcript" class="pt-gutter-xs border-t border-light-outline-variant/40 font-body text-body-md text-light-on-surface text-pretty">Preview sample text with your browser’s speech voices. This is separate from generated audio in TalkingBirds Studio.</p>
              </article>
            </div>
          </section>
        </div>
      </div>
