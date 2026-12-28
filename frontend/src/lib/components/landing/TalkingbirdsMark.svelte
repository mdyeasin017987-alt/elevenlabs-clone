<script lang="ts">
	let { size = 40 }: { size?: number } = $props();
</script>

<svg
	class="talkingbirds-mark"
	viewBox="0 0 40 40"
	width={size}
	height={size}
	aria-hidden="true"
>
	<rect width="40" height="40" rx="20" fill="currentColor" />
	<path
		d="M8 21.5c4.2-6.2 9.2-9.2 15-9.2 4.2 0 7.3 2 9 5.6-2 4.8-6 7.3-11.8 7.3-5.3 0-9.3-1.3-12.2-3.7Z"
		fill="white"
	/>
	<path d="m27.2 17.1 6 1.6-5.5 2.2" fill="#ffc85b" />
	<circle cx="24.6" cy="16.8" r="1.15" fill="#171717" />
</svg>

<style>
	.talkingbirds-mark {
		display: block;
		flex: 0 0 auto;
	}
</style>
