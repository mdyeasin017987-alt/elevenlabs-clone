<script lang="ts">
	let { color }: { color: string } = $props();
</script>

<svg
	class="voice-bird"
	viewBox="0 0 320 320"
	role="presentation"
	aria-hidden="true"
	style={`--bird-color: ${color}`}
>
	<path d="M99 175 43 219l75-8 16-33Z" fill="var(--bird-color)" />
	<ellipse cx="153" cy="180" rx="83" ry="98" fill="var(--bird-color)" />
	<circle cx="190" cy="105" r="53" fill="var(--bird-color)" />
	<path
		d="M106 164c29-36 71-35 104-4-10 33-37 52-70 46-19-4-30-17-34-42Z"
		fill="#171717"
		opacity=".12"
	/>
	<path d="m235 104 54 16-53 20 9-18Z" fill="#ffc85b" />
	<circle cx="207" cy="94" r="5.5" fill="#171717" />
	<circle cx="209" cy="92" r="1.8" fill="white" />
	<path d="M126 266c3 15 1 24-8 31m39-30c3 14 2 22-6 29" fill="none" stroke="#d7953f" stroke-width="8" stroke-linecap="round" />
	<path d="m111 296 17 1m19 0 17 1" fill="none" stroke="#d7953f" stroke-width="7" stroke-linecap="round" />
</svg>

<style>
	.voice-bird {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
</style>
