CREATE TABLE IF NOT EXISTS "payment_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"user_email" text,
	"plan_id" text,
	"amount_bdt" integer,
	"method" text NOT NULL,
	"trx_id" text NOT NULL,
	"sender_info" text,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone,
	CONSTRAINT "payment_transactions_trx_id_unique" UNIQUE("trx_id"),
	CONSTRAINT "payment_transactions_method_check" CHECK ("method" IN ('bKash', 'Nagad', 'Rocket', 'Upay', 'Binance')),
	CONSTRAINT "payment_transactions_status_check" CHECK ("status" IN ('PENDING', 'VERIFIED', 'REJECTED')),
	CONSTRAINT "payment_transactions_plan_id_check" CHECK ("plan_id" IS NULL OR "plan_id" IN ('plus', 'pro', 'max')),
	CONSTRAINT "payment_transactions_amount_bdt_check" CHECK ("amount_bdt" IS NULL OR "amount_bdt" > 0),
	CONSTRAINT "payment_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
ALTER TABLE "payment_transactions" ADD COLUMN IF NOT EXISTS "user_id" uuid;
--> statement-breakpoint
ALTER TABLE "payment_transactions" ADD COLUMN IF NOT EXISTS "user_email" text;
--> statement-breakpoint
ALTER TABLE "payment_transactions" ADD COLUMN IF NOT EXISTS "plan_id" text;
--> statement-breakpoint
ALTER TABLE "payment_transactions" ADD COLUMN IF NOT EXISTS "amount_bdt" integer;
--> statement-breakpoint
ALTER TABLE "payment_transactions" ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp with time zone;
--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM pg_constraint AS constraint_row
		JOIN pg_attribute AS column_row
			ON column_row.attrelid = constraint_row.conrelid
			AND column_row.attnum = ANY(constraint_row.conkey)
		WHERE constraint_row.conrelid = 'payment_transactions'::regclass
			AND constraint_row.contype = 'f'
			AND column_row.attname = 'user_id'
	) THEN
		ALTER TABLE "payment_transactions"
			ADD CONSTRAINT "payment_transactions_user_id_users_id_fk"
			FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null;
	END IF;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payment_transactions_user_idx" ON "payment_transactions" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payment_transactions_status_idx" ON "payment_transactions" USING btree ("status","created_at");
