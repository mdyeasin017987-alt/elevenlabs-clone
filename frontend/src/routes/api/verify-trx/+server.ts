import { json, type RequestHandler } from '@sveltejs/kit';
import { getPaymentTransactionStatus } from '#lib/server/payment-transactions';

const trxIdPattern = /^[A-Za-z0-9_-]{4,128}$/;

export const GET: RequestHandler = async ({ url }) => {
	const trxId = url.searchParams.get('trx_id')?.trim() ?? '';

	if (!trxIdPattern.test(trxId)) {
		return json(
			{ success: false, message: 'Provide a valid trx_id query parameter.' },
			{ status: 400 }
		);
	}

	try {
		const status = await getPaymentTransactionStatus(trxId);

		if (!status) {
			return json({ success: false, message: 'Transaction not found.' }, { status: 404 });
		}

		return json({ success: true, trx_id: trxId, status });
	} catch (error) {
		console.error(
			'[verify-trx] Unable to retrieve transaction status:',
			error instanceof Error ? error.message : 'Unknown database error'
		);
		return json(
			{ success: false, message: 'Transaction status is temporarily unavailable.' },
			{ status: 503 }
		);
	}
};
