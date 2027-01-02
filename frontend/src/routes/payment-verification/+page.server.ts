import { fail, type Actions } from '@sveltejs/kit';
import { paymentMethods, plans } from '#lib/payment/catalog';
import { getApiConfig, joinApiUrl } from '#lib/api/config';

const trxIdPattern = /^[A-Za-z0-9_-]{4,128}$/;

export const actions: Actions = {
	default: async ({ request, fetch }) => {
		const data = await request.formData();
		const text = (key: string) => String(data.get(key) ?? '').trim();
		const plan = plans.find((p) => p.id === text('plan'));
		const method = paymentMethods.find((m) => m === text('method'));
		const trxId = text('trx_id').toUpperCase();
		const senderInfo = text('sender_info');
		const token = text('access_token');

		if (!plan || !method) return fail(400, { message: 'Plan আর payment method বেছে নিন।' });
		if (!trxIdPattern.test(trxId)) return fail(400, { message: 'সঠিক Transaction ID দিন।' });
		if (senderInfo.length > 64) return fail(400, { message: 'Sender number অনেক বড়।' });
		if (!token) return fail(401, { message: 'আবার sign in করুন।' });

		try {
			const config = getApiConfig();
			if (config.configError) throw new Error(config.configError);
			const response = await fetch(joinApiUrl(config.apiBaseUrl, '/payments/transactions'), {
				method: 'POST',
				headers: {
					authorization: `Bearer ${token}`,
					'content-type': 'application/json'
				},
				body: JSON.stringify({
					planId: plan.id,
					method,
					trxId,
					senderInfo: senderInfo || null
				})
			});
			if (response.status === 401) return fail(401, { message: 'আবার sign in করুন।' });
			if (response.status === 409) {
				return fail(409, { message: 'এই Transaction ID আগেই জমা হয়েছে।' });
			}
			if (!response.ok) {
				throw new Error(`Payment transaction API returned ${response.status}`);
			}
		} catch (error) {
			console.error('[payment-verification]', error instanceof Error ? error.message : error);
			return fail(503, { message: 'এখন জমা নেওয়া যাচ্ছে না। একটু পরে চেষ্টা করুন।' });
		}

		return { success: true };
	}
};
