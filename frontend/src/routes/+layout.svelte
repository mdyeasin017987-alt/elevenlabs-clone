<script lang="ts">
	import '../app.css';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from '#lib/components/ui/sonner';
	import favicon from '#lib/assets/dohnilabs-logo.png';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} type="image/png" />
</svelte:head>

<ModeWatcher />
<Toaster richColors position="top-right" />

{@render children()}
