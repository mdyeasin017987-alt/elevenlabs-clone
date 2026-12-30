<script lang="ts">
  import NavPlanButton from '#lib/components/shared/NavPlanButton.svelte';
</script>

<header class="w-full pt-gutter-md px-gutter-md sm:px-page-margin sticky top-0 z-30">
      <div class="max-w-5xl mx-auto">
        <nav aria-label="Primary navigation" class="liquid-glass-nav rounded-full px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-md">
          <a href="#top" class="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-full pl-gutter-xs pr-gutter-sm py-gutter-xs">
            <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-primary text-light-on-primary shadow-sm">
              <span class="material-symbols-outlined text-title-lg" style="font-variation-settings: &#39;FILL&#39; 1;" aria-hidden="true">graphic_eq</span>
            </span>
            <span class="font-title text-title-lg text-light-on-surface">TalkingBirds</span>
          </a>
          <div class="hidden md:flex items-center gap-gutter-xs">
            <a href="#home" class="font-label text-label-lg text-light-on-surface bg-light-surface-container-low/80 px-gutter-md py-gutter-xs rounded-full transition-colors duration-state-change">Home</a>
            <a href="#pricing" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface px-gutter-md py-gutter-xs rounded-full transition-colors duration-state-change">Pricing</a>
            <a href="#about" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface px-gutter-md py-gutter-xs rounded-full transition-colors duration-state-change">About</a>
          </div>
          <div class="flex items-center gap-gutter-xs">
            <NavPlanButton href="#pricing">
              {#snippet guest()}
            <a href="/sign-in" class="font-label text-label-lg text-light-on-surface hover:text-light-on-surface-variant px-gutter-md py-gutter-xs rounded-full transition-colors duration-state-change">Login</a>
            <a href="/sign-up" class="inline-flex items-center justify-center apple-pill-btn inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary h-9 px-gutter-lg font-label text-label-lg hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">
              <span>Signup</span>
            </a>
              {/snippet}
            </NavPlanButton>
          </div>
        </nav>
      </div>
    </header>
