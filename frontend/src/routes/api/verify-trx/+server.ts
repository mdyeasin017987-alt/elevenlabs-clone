import { json, type RequestHandler } from '@sveltejs/kit';
import { getApiConfig, joinApiUrl } from '#lib/api/config';

const trxIdPattern = /^[A-Za-z0-9_-]{4,128}$/;

export const GET: RequestHandler = async ({ url, fetch }) => {
	const trxId = url.searchParams.get('trx_id')?.trim() ?? '';

	if (!trxIdPattern.test(trxId)) {
		return json(
			{ success: false, message: 'Provide a valid trx_id query parameter.' },
			{ status: 400 }
		);
	}

	try {
		const config = getApiConfig();
		if (config.configError) throw new Error(config.configError);
		const apiUrl = new URL(joinApiUrl(config.apiBaseUrl, '/payments/transactions/status'), url);
		apiUrl.searchParams.set('trx_id', trxId);
		const response = await fetch(apiUrl);
		if (response.status === 404) {
			return json({ success: false, message: 'Transaction not found.' }, { status: 404 });
		}
		if (!response.ok) {
			throw new Error(`Payment transaction API returned ${response.status}`);
		}
		const { data: result } = (await response.json()) as {
			data: { trx_id: string; status: string };
		};
		return json({ success: true, trx_id: result.trx_id, status: result.status });
	} catch (error) {
		console.error(
			'[verify-trx] Unable to retrieve transaction status:',
			error instanceof Error ? error.message : 'Unknown API error'
		);
		return json(
			{ success: false, message: 'Transaction status is temporarily unavailable.' },
			{ status: 503 }
		);
	}
};
