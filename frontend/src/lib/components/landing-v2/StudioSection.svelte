<script lang="ts">
  import logoUrl from '#lib/assets/talkingbirds-logo.jpg';
</script>

<section id="about" aria-label="TalkingBirds studio ecosystem" class="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-stretch">
        <div class="flex flex-col gap-gutter-lg">
          <article class="flex-1 rounded-xl bg-light-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md min-h-64">
            <div class="flex items-center justify-between">
              <span class="font-title text-title-lg text-light-on-surface tracking-tight">TALKINGBIRDS STUDIO</span>
              <span class="inline-flex items-center justify-center rounded-full bg-light-surface px-gutter-sm py-gutter-xs font-mono text-mono-sm text-light-on-surface-variant shadow-sm">Text to speech</span>
            </div>
            <div class="flex-1 flex items-center justify-center py-gutter-sm">
              <img src="/talkingbirds/ollie.webp" alt="TalkingBirds mascot" class="w-48 h-48 object-contain select-none">
            </div>
          </article>
          <article class="rounded-xl bg-light-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div class="flex items-start justify-between gap-gutter-md">
              <span class="font-title text-title-lg text-light-on-surface leading-none">Voice library</span>
              <a href="/voices" aria-label="Browse available voices" class="inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant text-light-on-surface hover:border-light-primary transition-colors duration-state-change">
                <span class="material-symbols-outlined text-title-lg" aria-hidden="true">north_east</span>
              </a>
            </div>
            <p class="font-body text-title-lg text-light-on-surface text-pretty">Browse available voices and preview sample text in your browser.</p>
            <div class="flex items-center justify-end -space-x-3 pt-gutter-xs">
              <img src="/talkingbirds/pip.webp" alt="Pip avatar" class="w-11 h-11 rounded-full bg-light-surface border-2 border-light-surface-container-low object-contain p-gutter-xs">
              <img src="/talkingbirds/rio.webp" alt="Rio avatar" class="w-11 h-11 rounded-full bg-light-surface border-2 border-light-surface-container-low object-contain p-gutter-xs">
              <img src="/talkingbirds/sunny.webp" alt="Sunny avatar" class="w-11 h-11 rounded-full bg-light-surface border-2 border-light-surface-container-low object-contain p-gutter-xs">
            </div>
          </article>
        </div>
        <div class="flex flex-col gap-gutter-lg">
          <article class="rounded-xl bg-light-surface-container-low p-gutter-md flex items-center gap-gutter-md">
            <div class="relative w-20 h-20 shrink-0 rounded-lg bg-light-surface flex items-center justify-center p-gutter-xs shadow-sm">
              <img src="/talkingbirds/pip.webp" alt="TalkingBirds mascot" class="w-full h-full object-contain select-none">
              <span class="absolute top-1 left-1 rounded-full bg-light-surface-container text-light-on-surface border border-light-outline-variant px-gutter-xs font-mono text-mono-sm">PREVIEW</span>
            </div>
            <div class="flex-1 min-w-0 flex flex-col gap-gutter-xs">
              <div class="flex items-center justify-between gap-gutter-sm">
                <h3 class="font-title text-label-lg text-light-on-surface truncate">Browser voice sample</h3>
                <span class="material-symbols-outlined text-title-lg text-light-on-surface-variant" aria-hidden="true">favorite</span>
              </div>
              <p class="font-body text-label-sm text-light-on-surface-variant line-clamp-2">This sample uses your browser’s speech voice, not generated TalkingBirds audio.</p>
              <div class="pt-gutter-xs">
                <span class="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface px-gutter-sm py-gutter-xs font-mono text-mono-sm text-light-on-surface shadow-sm">Browser preview</span>
              </div>
            </div>
          </article>
          <article class="rounded-xl bg-light-surface-container-low px-gutter-lg py-gutter-md flex items-center justify-around">
            <span class="material-symbols-outlined text-headline-lg text-light-on-surface" aria-hidden="true">graphic_eq</span>
            <span class="material-symbols-outlined text-headline-lg text-light-on-surface" aria-hidden="true">speed</span>
            <span class="material-symbols-outlined text-headline-lg text-light-on-surface" aria-hidden="true">translate</span>
            <span class="material-symbols-outlined text-headline-lg text-light-on-surface" aria-hidden="true">download</span>
          </article>
          <article class="flex-1 rounded-xl bg-light-primary pt-gutter-lg px-gutter-lg pb-0 flex flex-col justify-end overflow-hidden">
            <div class="w-full rounded-t-xl bg-light-surface p-gutter-md flex flex-col gap-gutter-md shadow-lg">
              <div class="flex items-center justify-between font-mono text-mono-sm text-light-on-surface">
                <span>9:41</span>
                <div class="flex items-center gap-gutter-xs">
                  <span class="material-symbols-outlined text-label-lg" aria-hidden="true">signal_cellular_alt</span>
                  <span class="material-symbols-outlined text-label-lg" aria-hidden="true">wifi</span>
                  <span class="material-symbols-outlined text-label-lg" aria-hidden="true">battery_full</span>
                </div>
              </div>
              <div class="flex items-center justify-between">
                <span class="material-symbols-outlined text-title-lg text-light-on-surface" aria-hidden="true">arrow_back</span>
                <span class="font-title text-label-lg text-light-on-surface">Generation history</span>
                <span class="w-5" aria-hidden="true"></span>
              </div>
              <div class="grid grid-cols-2 rounded-full bg-light-surface-container-low p-gutter-xs">
                <span class="rounded-full bg-light-surface py-gutter-xs text-center font-label text-label-sm text-light-on-surface shadow-sm">Completed</span>
                <span class="py-gutter-xs text-center font-label text-label-sm text-light-on-surface-variant">Download audio</span>
              </div>
              <div class="flex flex-col gap-gutter-sm pb-gutter-md">
                <div class="rounded-lg bg-light-surface-container-low px-gutter-md py-gutter-sm flex items-center justify-between">
                  <div class="flex items-center gap-gutter-sm">
                    <span class="material-symbols-outlined text-title-lg text-light-on-surface" aria-hidden="true">auto_awesome</span>
                    <span class="font-label text-label-sm text-light-on-surface">Credits charged per character</span>
                  </div>
                  <span class="inline-flex items-center w-9 h-5 rounded-full bg-light-primary p-gutter-xs justify-end">
                    <span class="w-3.5 h-3.5 rounded-full bg-light-on-primary"></span>
                  </span>
                </div>
                <div class="rounded-lg bg-light-surface-container-low px-gutter-md py-gutter-sm flex items-center justify-between">
                  <div class="flex items-center gap-gutter-sm">
                    <span class="material-symbols-outlined text-title-lg text-light-on-surface" aria-hidden="true">audio_file</span>
                    <span class="font-label text-label-sm text-light-on-surface">Download completed audio</span>
                  </div>
                  <span class="material-symbols-outlined text-label-lg text-light-on-surface-variant" aria-hidden="true">chevron_right</span>
                </div>
              </div>
            </div>
          </article>
        </div>
        <div class="flex flex-col gap-gutter-lg">
          <article class="rounded-xl bg-light-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-lg min-h-56 relative overflow-hidden">
            <div class="flex justify-center">
              <span class="rounded-full bg-light-surface px-gutter-md py-gutter-xs font-label text-label-sm text-light-on-surface shadow-sm">Switch language</span>
            </div>
            <div class="flex items-center justify-around py-gutter-sm">
              <div class="flex flex-col items-center gap-gutter-xs">
                <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary shadow-md">
                  <span class="material-symbols-outlined text-label-lg" aria-hidden="true">mic</span>
                </span>
                <span class="font-mono text-mono-sm text-light-on-surface-variant">Bangla / English</span>
              </div>
              <div class="flex-1 border-t border-dashed border-light-outline-variant mx-gutter-sm"></div>
              <div class="flex flex-col items-center gap-gutter-xs">
                <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary shadow-md">
                  <span class="material-symbols-outlined text-label-lg" aria-hidden="true">headphones</span>
                </span>
                <span class="font-mono text-mono-sm text-light-on-surface-variant">Audio</span>
              </div>
            </div>
            <div class="flex items-center justify-between">
              <span class="font-label text-label-sm tracking-wider uppercase text-light-on-surface">Text to speech</span>
              <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface text-light-on-surface shadow-sm">
                <span class="material-symbols-outlined text-label-lg" aria-hidden="true">near_me</span>
              </span>
            </div>
          </article>
          <div class="grid grid-cols-2 gap-gutter-lg">
            <article class="rounded-xl bg-light-surface-container-low p-gutter-lg flex items-center justify-center min-h-32">
              <span class="material-symbols-outlined text-headline-lg text-light-on-surface" style="font-variation-settings: &#39;FILL&#39; 1;" aria-hidden="true">favorite</span>
            </article>
            <article class="rounded-xl bg-light-primary text-light-on-primary p-gutter-lg flex flex-col items-center justify-center gap-gutter-xs min-h-32">
              <img src={logoUrl} alt="" aria-hidden="true" class="size-10 rounded-full object-cover" />
              <span class="font-title text-title-lg text-light-on-primary">TalkingBirds</span>
            </article>
          </div>
          <article class="flex-1 rounded-xl bg-light-surface-container-low p-gutter-lg flex items-center justify-between gap-gutter-md">
            <div class="flex flex-col gap-gutter-xs">
              <span class="font-title text-title-lg text-light-on-surface">Generate speech</span>
              <span class="font-body text-body-md text-light-on-surface-variant">Choose an available voice and model, then submit text for audio generation.</span>
            </div>
            <img src="/talkingbirds/ruby.webp" alt="Ruby character" class="w-24 h-24 shrink-0 object-contain select-none">
          </article>
        </div>
      </section>
