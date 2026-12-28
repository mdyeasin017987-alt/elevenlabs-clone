<script lang="ts">
	import TalkingbirdsMark from '#lib/components/landing/TalkingbirdsMark.svelte';

	const sections = [
		{
			heading: 'Create',
			links: [
				{ label: 'Studio', href: '/studio' },
				{ label: 'Voice library', href: '/voices' },
				{ label: 'Voice cloning', href: '/cloning' }
			]
		},
		{
			heading: 'Discover',
			links: [
				{ label: 'How it works', href: '/#features' },
				{ label: 'Use cases', href: '/#use-cases' },
				{ label: 'Meet the voices', href: '/#voices' }
			]
		}
	];
</script>

<footer class="site-footer" id="footer">
	<div class="container footer-inner">
		<div class="footer-top">
			<div class="brand-block">
				<a class="brand" href="/" aria-label="talkingbirds home">
					<TalkingbirdsMark size={36} />
					<span class="brand-name">talkingbirds</span>
				</a>
				<p>Natural speech for the words you want people to hear.</p>
			</div>
			{#each sections as section}
				<div class="footer-column">
					<h3>{section.heading}</h3>
					<ul>{#each section.links as link}<li><a href={link.href}>{link.label}</a></li>{/each}</ul>
				</div>
			{/each}
			<div class="footer-column footer-account">
				<h3>Your account</h3>
				<ul><li><a href="/sign-in">Sign in</a></li><li><a href="/sign-up">Create an account</a></li></ul>
			</div>
		</div>
		<div class="footer-bottom">
			<p>© 2026 talkingbirds. All rights reserved.</p>
			<a href="#home" class="back-to-top">Back to top <span aria-hidden="true">↑</span></a>
		</div>
	</div>
</footer>
