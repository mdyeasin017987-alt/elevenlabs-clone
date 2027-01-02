# Talkingbirds payment fixes

## What changed

1. **Every verified payment grants credits.** Each distinct payment approved as `VERIFIED` now adds the full allowance for the purchased plan. Re-buying the same plan or buying a lower plan while a higher plan is active no longer silently grants zero credits. Repeated review of the same transaction remains idempotent because only a `PENDING` transaction can transition to `VERIFIED` and create a grant.
2. **Credits still expire at the UTC calendar-month boundary.** This existing policy is now stated on the payment page. The new month's allowance begins at 00:00 UTC on the first day (06:00 Bangladesh time); unused previous-month credits do not roll over.
3. **Transaction IDs are canonicalized.** New IDs and status/review lookups are trimmed and uppercased before database operations. This applies to bKash, Nagad, Rocket, Upay, and Binance submissions.
4. **Legacy transaction IDs are reconciled.** Migration `0007_payment_credit_and_trx_normalization` uppercases existing IDs. For case-insensitive collisions, it prefers an already verified record, rejects the other submissions, preserves their submitted value in `original_trx_id`, and removes any duplicate grant associated with the rejected transaction. It also backfills verified transactions that previously received no grant due to the old plan-tier cap, while leaving existing grant rows untouched.
5. **Usage limits now sum paid grants.** The displayed plan remains the highest purchased tier in the current UTC month, while the credit limit is the sum of that month's payment grant rows.

## Deployment

1. Take a database backup before migration.
2. Deploy the backend code and run the migration from `backend/backend`:

   ```bash
   pnpm db:migrate
   ```

3. Deploy the frontend so the UTC expiry notice is visible.
4. Verify one new payment for each scenario: repeat same plan, lower plan after higher plan, and case-variant duplicate transaction ID.

## Tests

Added/updated tests cover uppercase normalization, repeated purchases, lower-tier purchases after a higher tier, idempotent review, and cumulative monthly credit limits.

Run from `backend/backend`:

```bash
pnpm test -- src/payments/payments.service.spec.ts src/usage/usage.service.spec.ts
pnpm build
```

The source files passed TypeScript syntax transpilation in the preparation environment. Full dependency-backed tests/build and a live PostgreSQL migration were not run here.
