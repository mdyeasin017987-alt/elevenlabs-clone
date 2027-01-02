<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance, type SubmitFunction } from '$app/forms';
	import { page } from '$app/state';
	import { CircleHelp, Copy, House, LoaderCircle, LockKeyhole, ShieldCheck } from '@lucide/svelte';
	import logo from '#lib/assets/talkingbirds-logo.jpg';
	import { refreshSession } from '#lib/api/auth';
	import { getAccessToken } from '#lib/api/token';
	import MethodPicker from '#lib/components/payment/MethodPicker.svelte';
	import PlanPicker from '#lib/components/payment/PlanPicker.svelte';
	import { ink, tilt } from '#lib/components/payment/ink';
	import { plans, receiverNumber, binanceNumber ,type PaymentMethod, type PlanId } from '#lib/payment/catalog';

	let planId = $state<PlanId>(plans.find((p) => p.id === page.url.searchParams.get('plan'))?.id ?? 'pro');
	let method = $state<PaymentMethod>('bKash');
	let email = $state<string | null>(null);
	let checking = $state(true);
	let busy = $state(false);
	let done = $state(false);
	let message = $state('');
	let copied = $state('');
	const amount = $derived(plans.find((p) => p.id === planId)!.amount);
	const payTo = $derived(method === 'Binance' ? binanceNumber : receiverNumber);

	async function loadUser() {
		const session = await refreshSession();
		email = session.ok ? (session.data.user?.email ?? null) : null;
		checking = false;
	}
	onMount(loadUser);

	const submit: SubmitFunction = async ({ formData, cancel }) => {
		busy = true;
		message = '';
		await loadUser();
		const token = getAccessToken();
		if (!email || !token) {
			busy = false;
			message = 'Payment জমা দিতে আগে sign in করুন।';
			return cancel();
		}
		formData.set('access_token', token);
		return async ({ result }) => {
			busy = false;
			if (result.type === 'success') done = true;
			else if (result.type === 'failure') message = String(result.data?.message ?? '');
			else message = 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।';
		};
	};

	async function copy() {
		const value = payTo;
		await navigator.clipboard.writeText(value);
		copied = value;
	}
</script>

<svelte:head><title>Verify a payment - TalkingBirds</title></svelte:head>

<main class="min-h-screen bg-black px-4 py-6 text-neutral-900 lg:py-10">
	<div class="mx-auto max-w-md overflow-clip rounded-[2rem] bg-white lg:max-w-5xl">
		<header class="flex items-center gap-3 px-5 py-4 lg:px-8">
			<img src={logo} alt="" class="size-10 rounded-full" />
			<div class="mr-auto">
				<p class="font-semibold">TalkingBirds</p>
				<p class="text-xs text-neutral-500">{email ?? 'Payment verification'}</p>
			</div>
			<a href="/" aria-label="Home" class="rounded-full bg-neutral-100 p-2.5"><House class="size-4" /></a>
			<button type="button" aria-label="Help" onclick={() => (message = 'Payment confirmation SMS-এ TrxID পাবেন।')} class="rounded-full bg-neutral-100 p-2.5"><CircleHelp class="size-4" /></button>
			<ShieldCheck class="size-5" />
		</header>

		{#if done}
			<div class="px-6 py-14 text-center" aria-live="polite">
				<p class="inline-block rounded-full bg-black px-4 py-1 text-sm font-semibold text-white">Pending review</p>
				<p class="mt-4">আপনার Transaction ID জমা হয়েছে। যাচাই হলে এই payment-এর নির্ধারিত credits যোগ হবে।</p>
			</div>
		{:else}
			<form method="POST" use:enhance={submit} class="grid gap-6 p-5 lg:grid-cols-2 lg:gap-10 lg:px-8">
				<input type="hidden" name="plan" value={planId} />
				<input type="hidden" name="method" value={method} />

				<section class="min-w-0 lg:sticky lg:top-6 lg:self-start">
					<h2 class="mb-2 text-sm font-semibold text-neutral-500">১. Plan বেছে নিন</h2>
					<PlanPicker bind:selected={planId} />
					<p class="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Paid plan-এর credits ৩০ দিন নয়—বর্তমান UTC calendar month-এর শেষ পর্যন্ত valid থাকবে। প্রতি মাসের ১ তারিখ 00:00 UTC-তে monthly allowance reset হয় (বাংলাদেশ সময় সকাল ৬টা)। মাসের শেষ দিনে payment approve হলে পরের দিন নতুন মাস শুরু হওয়ায় আগের মাসের unused credits আর থাকবে না।</p>
				</section>

				<section class="min-w-0 space-y-4">
					<h2 class="text-sm font-semibold text-neutral-500">২. Payment method বেছে নিন</h2>
					<MethodPicker bind:selected={method} />

					<div {@attach tilt} class="relative isolate flex flex-wrap items-center justify-between gap-2 overflow-hidden rounded-2xl bg-black p-4 text-white transition-transform">
						<canvas {@attach ink} class="absolute inset-0 -z-10 size-full" aria-hidden="true"></canvas>
						<div>
							<p class="text-sm text-neutral-300">
								{method === 'Binance' ? `এই Binance ID-তে ৳${amount}-এর সমমূল্য পাঠান` : `${method} থেকে এই নম্বরে ৳${amount} পাঠান`}
							</p>
							<p class="text-3xl font-extrabold">{payTo}</p>
						</div>
						<button type="button" onclick={copy} class="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-black"><Copy class="size-4" />{copied === payTo ? 'Copied' : 'Copy'}</button>
					</div>

					<label class="block text-sm font-semibold">Transaction ID
						<input name="trx_id" required minlength="4" maxlength="128" pattern="[A-Za-z0-9_\-]+" autocomplete="off" placeholder="e.g. 8F2K7D9A" class="mt-1 w-full rounded-2xl border-2 border-black p-3.5 text-xl font-bold placeholder:font-normal placeholder:text-neutral-400" />
					</label>
					<label class="block text-sm text-neutral-500">Sender number (optional)
						<input name="sender_info" maxlength="64" autocomplete="tel" class="mt-1 w-full rounded-2xl border border-neutral-300 p-3 text-base text-black" />
					</label>

					{#if message}<p role="alert" class="text-sm font-bold">{message}</p>{/if}
					{#if !checking && !email}<a href="/sign-in" class="block text-sm font-bold underline">Sign in করুন</a>{/if}

					<button disabled={busy || checking} class="flex w-full items-center justify-center gap-2 rounded-full bg-black py-4 text-lg font-extrabold text-white disabled:opacity-60">
						{#if busy}<LoaderCircle class="size-5 animate-spin" />Submitting…{:else}<LockKeyhole class="size-5" />Submit for review{/if}
					</button>
				</section>
			</form>
		{/if}
	</div>
</main>
