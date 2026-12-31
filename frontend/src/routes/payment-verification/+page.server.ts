import { fail, type Actions } from '@sveltejs/kit';
import {
	createPaymentTransaction,
	paymentMethods,
	type PaymentMethod
} from '#lib/server/payment-transactions';

const trxIdPattern = /^[A-Za-z0-9_-]{4,128}$/;

function isPaymentMethod(value: FormDataEntryValue | null): value is PaymentMethod {
	return typeof value === 'string' && paymentMethods.some((method) => method === value);
}

export const actions: Actions = {
	default: async ({ request }) => {
		const formData = await request.formData();
		const methodValue = formData.get('method');
		const trxId = String(formData.get('trx_id') ?? '').trim();
		const senderInfo = String(formData.get('sender_info') ?? '').trim();

		if (!isPaymentMethod(methodValue)) {
			return fail(400, { success: false, message: 'Choose a valid payment method.' });
		}

		if (!trxId) {
			return fail(400, { success: false, message: 'Enter your transaction ID.' });
		}

		if (!trxIdPattern.test(trxId)) {
			return fail(400, {
				success: false,
				message: 'Enter a valid transaction ID (4–128 letters, numbers, dashes, or underscores).'
			});
		}

		if (senderInfo.length > 64) {
			return fail(400, {
				success: false,
				message: 'Phone number or sender ID must be 64 characters or fewer.'
			});
		}

		try {
			const transaction = await createPaymentTransaction({
				method: methodValue,
				trxId,
				senderInfo: senderInfo || null
			});

			if (!transaction) {
				return fail(409, {
					success: false,
					message: 'This transaction ID has already been submitted.'
				});
			}
		} catch (error) {
			console.error(
				'[payment-verification] Unable to save transaction:',
				error instanceof Error ? error.message : 'Unknown database error'
			);
			return fail(503, {
				success: false,
				message: 'Payment verification is temporarily unavailable. Please try again later.'
			});
		}

		return {
			success: true,
			status: 'PENDING',
			message: '৩০ মিনিট অপেক্ষা করুন, আমরা আপনাকে মেসেজ দিয়ে আপনার Trx কমপ্লিট করে দিব।'
		};
	}
};
