<script lang="ts">
	import logoUrl from '#lib/assets/talkingbirds-logo.jpg';

	let { compact = false }: { compact?: boolean } = $props();
</script>

<img
	src={logoUrl}
	alt=""
	aria-hidden="true"
	class:compact
	class="brand-mark"
	width={compact ? 34 : 48}
	height={compact ? 34 : 48}
/>

<style>
	.brand-mark {
		display: block;
		width: 48px;
		height: 48px;
		flex: 0 0 auto;
		object-fit: contain;
	}
	.brand-mark.compact {
		width: 34px;
		height: 34px;
	}
</style>
