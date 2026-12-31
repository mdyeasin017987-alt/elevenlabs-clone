CREATE TABLE IF NOT EXISTS payment_transactions (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	method text NOT NULL CHECK (method IN ('bKash', 'Nagad', 'Rocket', 'Upay', 'Binance')),
	trx_id text NOT NULL UNIQUE,
	sender_info text,
	status text NOT NULL DEFAULT 'PENDING'
		CHECK (status IN ('PENDING', 'VERIFIED', 'REJECTED')),
	created_at timestamptz NOT NULL DEFAULT NOW()
);
