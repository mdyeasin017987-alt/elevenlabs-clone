<script lang="ts">
  import { PUBLIC_API_BASE_URL } from '$app/env/public';
  import logoUrl from '#lib/assets/talkingbirds-logo.jpg';

  const apiDocsUrl = PUBLIC_API_BASE_URL
    ? `${PUBLIC_API_BASE_URL.replace(/\/+$/, '')}/docs`
    : undefined;
</script>

<footer class="w-full px-gutter-md sm:px-page-margin pb-section">
      <div class="max-w-6xl mx-auto w-full border-t border-light-outline-variant/60 pt-gutter-2xl">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl">
          <div class="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
            <a href="#top" class="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-full pr-gutter-sm py-gutter-xs">
              <img src={logoUrl} alt="" aria-hidden="true" class="h-8 w-8 rounded-full object-cover shadow-sm" />
              <span class="font-title text-title-lg text-light-on-surface">TalkingBirds</span>
            </a>
            <p class="font-body text-body-md text-light-on-surface-variant text-pretty max-w-sm">
              Generate speech from text in Bangla and English with the models and voices available in TalkingBirds.
            </p>
            <div class="inline-flex items-center gap-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant/70 px-gutter-md py-gutter-xs">
              <span class="w-2 h-2 rounded-full bg-light-primary" aria-hidden="true"></span>
              <span class="font-mono text-mono-sm text-light-on-surface-variant">Preview voices in your browser</span>
            </div>
          </div>
          <div class="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-gutter-xl">
            <div class="flex flex-col gap-gutter-md">
              <h3 class="font-label text-label-sm uppercase tracking-wider text-light-outline">Product</h3>
              <ul class="flex flex-col gap-gutter-sm">
                <li><a href="/voices" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">Voices</a></li>
                <li><a href="#products" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">Showcase</a></li>
                <li><a href="/studio" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">Studio</a></li>
                <li><a href="/history" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">History</a></li>
              </ul>
            </div>
            <div class="flex flex-col gap-gutter-md">
              <h3 class="font-label text-label-sm uppercase tracking-wider text-light-outline">Monthly credits</h3>
              <ul class="flex flex-col gap-gutter-sm">
                <li><a href="#pricing" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">Free · 6,000 / month</a></li>
                <li><a href="#pricing" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">Plus · 20,000 / month</a></li>
                <li><a href="#pricing" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">Pro · 60,000 / month</a></li>
                <li><a href="#pricing" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">Max · 100,000 / month</a></li>
              </ul>
            </div>
            <div class="flex flex-col gap-gutter-md">
              <h3 class="font-label text-label-sm uppercase tracking-wider text-light-outline">Company</h3>
              <ul class="flex flex-col gap-gutter-sm">
                <li><a href="#about" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">About TalkingBirds</a></li>
                {#if apiDocsUrl}
                  <li><a href={apiDocsUrl} class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">Developer API</a></li>
                {/if}
              </ul>
            </div>
          </div>
        </div>
        <div class="mt-gutter-2xl pt-gutter-lg border-t border-light-outline-variant/50 flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <p class="font-body text-body-md text-light-on-surface-variant">
            © 2026 TalkingBirds Audio. All rights reserved.
          </p>
          <div class="flex items-center gap-gutter-lg">
            <span class="font-mono text-mono-sm text-light-outline">EN-US · BDT (tk)</span>
            <a href="#top" class="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface hover:text-light-on-surface-variant transition-colors duration-state-change">
              <span>Back to top</span>
              <span class="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_upward</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
