import { fail, type Actions } from '@sveltejs/kit';
import { paymentMethods, plans } from '#lib/payment/catalog';
import { getUserFromToken } from '#lib/server/current-user';
import { createPaymentTransaction } from '#lib/server/payment-transactions';

const trxIdPattern = /^[A-Za-z0-9_-]{4,128}$/;

export const actions: Actions = {
	default: async ({ request, fetch }) => {
		const data = await request.formData();
		const text = (key: string) => String(data.get(key) ?? '').trim();
		const plan = plans.find((p) => p.id === text('plan'));
		const method = paymentMethods.find((m) => m === text('method'));
		const trxId = text('trx_id');
		const senderInfo = text('sender_info');

		if (!plan || !method) return fail(400, { message: 'Plan আর payment method বেছে নিন।' });
		if (!trxIdPattern.test(trxId)) return fail(400, { message: 'সঠিক Transaction ID দিন।' });
		if (senderInfo.length > 64) return fail(400, { message: 'Sender number অনেক বড়।' });

		try {
			const user = await getUserFromToken(text('access_token'), fetch);
			if (!user) return fail(401, { message: 'আবার sign in করুন।' });

			const saved = await createPaymentTransaction({
				userId: user.id,
				userEmail: user.email,
				planId: plan.id,
				amountBdt: plan.amount, // দাম সবসময় server থেকে
				method,
				trxId,
				senderInfo: senderInfo || null
			});
			if (!saved) return fail(409, { message: 'এই Transaction ID আগেই জমা হয়েছে।' });
		} catch (error) {
			console.error('[payment-verification]', error instanceof Error ? error.message : error);
			return fail(503, { message: 'এখন জমা নেওয়া যাচ্ছে না। একটু পরে চেষ্টা করুন।' });
		}

		return { success: true };
	}
};
