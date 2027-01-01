-- নতুন ও পুরোনো দুই database-এই চালানো যায়। Nest-এর "users" table যে database-এ, সেখানেই চালান।
CREATE TABLE IF NOT EXISTS payment_transactions (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	method text NOT NULL CHECK (method IN ('bKash', 'Nagad', 'Rocket', 'Upay', 'Binance')),
	trx_id text NOT NULL UNIQUE,
	sender_info text,
	status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'VERIFIED', 'REJECTED')),
	created_at timestamptz NOT NULL DEFAULT NOW()
);

-- পুরোনো row-তে user জানা নেই, তাই column-গুলো nullable
ALTER TABLE payment_transactions
	ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES users(id) ON DELETE SET NULL,
	ADD COLUMN IF NOT EXISTS user_email text,
	ADD COLUMN IF NOT EXISTS plan_id text CHECK (plan_id IN ('plus', 'pro', 'max')),
	ADD COLUMN IF NOT EXISTS amount_bdt integer CHECK (amount_bdt > 0),
	ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

CREATE INDEX IF NOT EXISTS payment_transactions_user_idx ON payment_transactions (user_id);
CREATE INDEX IF NOT EXISTS payment_transactions_status_idx ON payment_transactions (status, created_at);

-- কে কী কিনল (pending তালিকা)
-- SELECT p.trx_id, p.method, p.plan_id, p.amount_bdt, p.sender_info, u.name, u.email
-- FROM payment_transactions p LEFT JOIN users u ON u.id = p.user_id
-- WHERE p.status = 'PENDING' ORDER BY p.created_at;

-- টাকা মিলিয়ে approve (status বদলানো আর credit দেওয়া একসাথে হয়; একই TrxID দুবার credit পায় না)।
-- grant = plan-এর মোট credit - free 6,000। USAGE_MONTHLY_CREDITS বদলালে এখানেও বদলান।
-- WITH approved AS (
--   UPDATE payment_transactions SET status = 'VERIFIED', reviewed_at = NOW()
--   WHERE trx_id = 'TRX_ID' AND status = 'PENDING' AND user_id IS NOT NULL AND plan_id IS NOT NULL
--   RETURNING user_id, plan_id, trx_id
-- )
-- INSERT INTO usage_ledger (user_id, type, credits_delta, description)
-- SELECT user_id, 'grant',
--   CASE plan_id WHEN 'plus' THEN 14000 WHEN 'pro' THEN 54000 WHEN 'max' THEN 94000 END,
--   initcap(plan_id) || ' plan (TrxID ' || trx_id || ')'
-- FROM approved;
