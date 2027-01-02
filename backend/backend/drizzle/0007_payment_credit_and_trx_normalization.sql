ALTER TABLE "payment_transactions"
  ADD COLUMN IF NOT EXISTS "original_trx_id" text;
--> statement-breakpoint

-- For legacy case-colliding IDs, keep one canonical payment (prefer an
-- already-verified record), reject the other submissions, and preserve their
-- original IDs for audit. Remove any grant rows created by duplicate approvals.
WITH ranked AS (
  SELECT
    "id",
    "trx_id",
    "user_id",
    "plan_id",
    row_number() OVER (
      PARTITION BY upper(btrim("trx_id"))
      ORDER BY
        CASE "status"
          WHEN 'VERIFIED' THEN 0
          WHEN 'PENDING' THEN 1
          ELSE 2
        END,
        "created_at" ASC,
        "id" ASC
    ) AS duplicate_rank
  FROM "payment_transactions"
), duplicates AS (
  SELECT * FROM ranked WHERE duplicate_rank > 1
)
DELETE FROM "usage_ledger" AS ledger
USING duplicates
WHERE duplicates."user_id" IS NOT NULL
  AND ledger."user_id" = duplicates."user_id"
  AND ledger."type" = 'grant'
  AND ledger."description" =
    (CASE duplicates."plan_id"
      WHEN 'plus' THEN 'Plus'
      WHEN 'pro' THEN 'Pro'
      WHEN 'max' THEN 'Max'
      ELSE ''
    END) || ' plan payment ' || duplicates."trx_id";
--> statement-breakpoint

WITH ranked AS (
  SELECT
    "id",
    "trx_id",
    row_number() OVER (
      PARTITION BY upper(btrim("trx_id"))
      ORDER BY
        CASE "status"
          WHEN 'VERIFIED' THEN 0
          WHEN 'PENDING' THEN 1
          ELSE 2
        END,
        "created_at" ASC,
        "id" ASC
    ) AS duplicate_rank
  FROM "payment_transactions"
)
UPDATE "payment_transactions" AS payment
SET
  "original_trx_id" = ranked."trx_id",
  "trx_id" = 'DUPLICATE-' || payment."id"::text,
  "status" = 'REJECTED',
  "reviewed_at" = COALESCE(payment."reviewed_at", now())
FROM ranked
WHERE payment."id" = ranked."id"
  AND ranked.duplicate_rank > 1;
--> statement-breakpoint

-- Normalize descriptions of existing grants before uppercasing transaction IDs,
-- so the backfill below recognizes grants that were recorded with lowercase IDs.
UPDATE "usage_ledger" AS ledger
SET "description" =
  (CASE payment."plan_id"
    WHEN 'plus' THEN 'Plus'
    WHEN 'pro' THEN 'Pro'
    WHEN 'max' THEN 'Max'
  END) || ' plan payment ' || upper(btrim(payment."trx_id"))
FROM "payment_transactions" AS payment
WHERE payment."status" = 'VERIFIED'
  AND payment."user_id" = ledger."user_id"
  AND payment."plan_id" IN ('plus', 'pro', 'max')
  AND ledger."type" = 'grant'
  AND ledger."description" =
    (CASE payment."plan_id"
      WHEN 'plus' THEN 'Plus'
      WHEN 'pro' THEN 'Pro'
      WHEN 'max' THEN 'Max'
    END) || ' plan payment ' || payment."trx_id";
--> statement-breakpoint

-- Canonicalize all remaining IDs. New writes and lookups use this same form.
UPDATE "payment_transactions"
SET "trx_id" = upper(btrim("trx_id"));
--> statement-breakpoint

-- Backfill previously verified payments that never received a grant because
-- the old monthly-tier cap suppressed same-tier or lower-tier purchases.
-- Existing grants (including historical upgrade-difference grants) are kept.
INSERT INTO "usage_ledger" (
  "user_id",
  "type",
  "status",
  "credits_delta",
  "characters",
  "description"
)
SELECT
  payment."user_id",
  'grant',
  'settled',
  CASE payment."plan_id"
    WHEN 'plus' THEN 20000
    WHEN 'pro' THEN 60000
    WHEN 'max' THEN 100000
  END,
  0,
  (CASE payment."plan_id"
    WHEN 'plus' THEN 'Plus'
    WHEN 'pro' THEN 'Pro'
    WHEN 'max' THEN 'Max'
  END) || ' plan payment ' || payment."trx_id"
FROM "payment_transactions" AS payment
WHERE payment."status" = 'VERIFIED'
  AND payment."user_id" IS NOT NULL
  AND payment."plan_id" IN ('plus', 'pro', 'max')
  AND NOT EXISTS (
    SELECT 1
    FROM "usage_ledger" AS ledger
    WHERE ledger."user_id" = payment."user_id"
      AND ledger."type" = 'grant'
      AND ledger."description" =
        (CASE payment."plan_id"
          WHEN 'plus' THEN 'Plus'
          WHEN 'pro' THEN 'Pro'
          WHEN 'max' THEN 'Max'
        END) || ' plan payment ' || payment."trx_id"
  );
