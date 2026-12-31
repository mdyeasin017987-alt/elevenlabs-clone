import { DATABASE_URL } from '$app/env/private';
import { Pool } from 'pg';

import type { PaymentMethod, PlanId } from '../payment/catalog';

export type PaymentStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

let pool: Pool | undefined;

function getPool(): Pool {
	if (!DATABASE_URL) {
		throw new Error('DATABASE_URL is required for payment transaction verification.');
	}

	if (!pool) {
		pool = new Pool({ connectionString: DATABASE_URL, max: 5 });
	}

	return pool;
}

export async function createPaymentTransaction(input: {
	userId: string;
	userEmail: string;
	planId: PlanId;
	amountBdt: number;
	method: PaymentMethod;
	trxId: string;
	senderInfo: string | null;
}): Promise<{ id: string } | null> {
	const result = await getPool().query<{ id: string }>(
		`INSERT INTO payment_transactions
		   (user_id, user_email, plan_id, amount_bdt, method, trx_id, sender_info)
		 VALUES ($1, $2, $3, $4, $5, $6, $7)
		 ON CONFLICT (trx_id) DO NOTHING
		 RETURNING id`,
		[input.userId, input.userEmail, input.planId, input.amountBdt, input.method, input.trxId, input.senderInfo]
	);

	return result.rows[0] ?? null;
}

export async function getPaymentTransactionStatus(trxId: string): Promise<PaymentStatus | null> {
	const result = await getPool().query<{ status: PaymentStatus }>(
		'SELECT status FROM payment_transactions WHERE trx_id = $1 LIMIT 1',
		[trxId]
	);

	return result.rows[0]?.status ?? null;
}
