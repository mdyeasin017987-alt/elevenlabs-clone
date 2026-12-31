<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { ArrowLeft, Check, Clock3, LoaderCircle, LockKeyhole, ShieldCheck } from '@lucide/svelte';

	const methods = [
		{ id: 'bKash', label: 'bKash', detail: 'Mobile banking', mark: 'b', color: 'bg-[#e2136e]' },
		{ id: 'Nagad', label: 'Nagad', detail: 'Mobile banking', mark: 'N', color: 'bg-[#f36f21]' },
		{ id: 'Rocket', label: 'Rocket', detail: 'Mobile banking', mark: 'R', color: 'bg-[#8c3494]' },
		{ id: 'Upay', label: 'Upay', detail: 'Mobile banking', mark: 'u', color: 'bg-[#00a95c]' },
		{ id: 'Binance', label: 'Binance', detail: 'Crypto transfer', mark: 'B', color: 'bg-[#f0b90b]' }
	] as const;

	const successMessage = '৩০ মিনিট অপেক্ষা করুন, আমরা আপনাকে মেসেজ দিয়ে আপনার Trx কমপ্লিট করে দিব।';

	let selectedMethod = $state<(typeof methods)[number]['id']>('bKash');
	let isSubmitting = $state(false);
	let isSubmitted = $state(false);
	let errorMessage = $state('');

	const enhancePaymentForm: SubmitFunction = () => {
		errorMessage = '';
		isSubmitting = true;

		return async ({ result, update }) => {
			try {
				await update({ reset: false });

				if (
					result.type === 'success' &&
					result.data &&
					'success' in result.data &&
					result.data.success === true
				) {
					isSubmitted = true;
				} else if (result.type === 'failure') {
					errorMessage =
						result.data && 'message' in result.data && typeof result.data.message === 'string'
							? result.data.message
							: 'We could not verify this submission. Please try again.';
				} else if (result.type === 'error') {
					errorMessage = 'Something went wrong. Please try again.';
				}
			} finally {
				isSubmitting = false;
			}
		};
	}
</script>

<svelte:head>
	<title>Verify a payment - TalkingBirds</title>
	<meta
		name="description"
		content="Submit your payment transaction ID for secure verification."
	/>
</svelte:head>

<main class="min-h-screen bg-[#f7f8fb] px-4 py-8 text-slate-950 dark:bg-[#10131b] dark:text-slate-100 sm:px-6 sm:py-12">
	<div class="mx-auto max-w-5xl">
		<a
			href="/"
			class="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 dark:text-slate-400 dark:hover:text-white"
		>
			<ArrowLeft class="size-4" />
			Back to home
		</a>

		<div class="mx-auto mt-8 max-w-2xl">
			<div class="mb-7 text-center">
				<div class="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300">
					<ShieldCheck class="size-6" />
				</div>
				<p class="text-xs font-semibold uppercase tracking-[0.18em] text-violet-700 dark:text-violet-300">
					Secure checkout
				</p>
				<h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Verify your payment</h1>
				<p class="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500 dark:text-slate-400">
					Choose the payment method you used, then send money to this number <span class="font-semibold bg-amber-200">01798735945</span> and enter the transaction ID from your receipt.
				</p>
			</div>

			<section class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_70px_-44px_rgba(15,23,42,0.38)] dark:border-white/10 dark:bg-[#191d28]">
				{#if isSubmitted}
					<div class="px-6 py-10 text-center sm:px-10 sm:py-14" aria-live="polite">
						<div class="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
							<Check class="size-7" strokeWidth={2.5} />
						</div>
						<div class="mt-5 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-200">
							<span class="size-1.5 rounded-full bg-amber-500"></span>
							Pending Verification
						</div>
						<h2 class="mt-4 text-xl font-semibold">Your transaction is in the queue</h2>
						<p class="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">{successMessage}</p>
					</div>
				{:else}
					<div class="border-b border-slate-100 px-6 py-5 dark:border-white/10 sm:px-8">
						<div class="flex items-center justify-between gap-4">
							<div>
								<h2 class="font-semibold">Payment details</h2>
								<p class="mt-1 text-sm text-slate-500 dark:text-slate-400">All fields marked required must be filled.</p>
							</div>
							<div class="hidden items-center gap-1.5 text-xs text-slate-400 sm:flex">
								<LockKeyhole class="size-3.5" />
								Secure submission
							</div>
						</div>
					</div>

					<form
						method="POST"
						use:enhance={enhancePaymentForm}
						class="space-y-7 px-6 py-6 sm:px-8 sm:py-8"
						aria-busy={isSubmitting}
					>
						<fieldset class="space-y-3">
							<legend class="text-sm font-semibold">Payment method <span class="text-rose-600">*</span></legend>
							<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
								{#each methods as method}
									<button
										type="button"
										aria-pressed={selectedMethod === method.id}
										onclick={() => (selectedMethod = method.id)}
										class={`group flex min-h-16 items-center gap-3 rounded-xl border p-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
											selectedMethod === method.id
												? 'border-violet-500 bg-violet-50 ring-2 ring-violet-500/15 dark:border-violet-400 dark:bg-violet-400/10 dark:ring-violet-400/15'
												: 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/20 dark:hover:bg-white/[0.04]'
										}`}
									>
										<span class={`grid size-9 shrink-0 place-items-center rounded-lg text-sm font-bold text-white ${method.color}`}>
											{method.mark}
										</span>
										<span class="min-w-0">
											<span class="block text-sm font-semibold">{method.label}</span>
											<span class="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">{method.detail}</span>
										</span>
										{#if selectedMethod === method.id}
											<Check class="ml-auto size-4 shrink-0 text-violet-700 dark:text-violet-300" />
										{/if}
									</button>
								{/each}
							</div>
							<input type="hidden" name="method" value={selectedMethod} />
						</fieldset>

						<div class="space-y-5">
							<div class="space-y-2">
								<label for="trx_id" class="block text-sm font-semibold">
									Transaction ID <span class="text-rose-600">*</span>
								</label>
								<input
									id="trx_id"
									name="trx_id"
									type="text"
									required
									minlength="4"
									maxlength="128"
									pattern="[A-Za-z0-9_-]+"
									autocomplete="off"
									placeholder="e.g. 8F2K7D9A"
									class="h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 dark:border-white/10 dark:bg-white/[0.03] dark:placeholder:text-slate-500 dark:focus:border-violet-400 dark:focus:ring-violet-400/10"
								/>
								<p class="text-xs leading-5 text-slate-500 dark:text-slate-400">
									Find the TrxID or TxID in your payment confirmation message or receipt.
								</p>
							</div>

							<div class="space-y-2">
								<label for="sender_info" class="block text-sm font-semibold">
									Phone number or sender ID <span class="font-normal text-slate-400">(optional)</span>
								</label>
								<input
									id="sender_info"
									name="sender_info"
									type="text"
									maxlength="64"
									autocomplete="tel"
									placeholder="The number or account you paid from"
									class="h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 dark:border-white/10 dark:bg-white/[0.03] dark:placeholder:text-slate-500 dark:focus:border-violet-400 dark:focus:ring-violet-400/10"
								/>
							</div>
						</div>

						{#if errorMessage}
							<div
								class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-300/20 dark:bg-rose-300/10 dark:text-rose-200"
								role="alert"
							>
								{errorMessage}
							</div>
						{/if}

						<div class="space-y-3">
							<button
								type="submit"
								disabled={isSubmitting}
								class="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-65 dark:bg-violet-500 dark:hover:bg-violet-400"
							>
								{#if isSubmitting}
									<LoaderCircle class="size-4 animate-spin" />
									Submitting…
								{:else}
									Verify Payment
								{/if}
							</button>
							<p class="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500 dark:text-slate-400">
								<Clock3 class="size-3.5" />
								Most submissions are reviewed within 30 minutes.
							</p>
						</div>
					</form>
				{/if}
			</section>

			<p class="mt-5 text-center text-xs leading-5 text-slate-400">
				Your transaction details are used only to locate and verify your payment.
			</p>
		</div>
	</div>
</main>
