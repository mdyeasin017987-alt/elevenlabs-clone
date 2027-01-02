import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

import { users } from './users.schema.js';

export const paymentTransactions = pgTable(
  'payment_transactions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    userEmail: text('user_email'),
    planId: text('plan_id'),
    amountBdt: integer('amount_bdt'),
    method: text('method').notNull(),
    trxId: text('trx_id').notNull().unique(),
    originalTrxId: text('original_trx_id'),
    senderInfo: text('sender_info'),
    status: text('status').notNull().default('PENDING'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  },
  (table) => [
    check(
      'payment_transactions_method_check',
      sql`${table.method} IN ('bKash', 'Nagad', 'Rocket', 'Upay', 'Binance')`,
    ),
    check(
      'payment_transactions_status_check',
      sql`${table.status} IN ('PENDING', 'VERIFIED', 'REJECTED')`,
    ),
    check(
      'payment_transactions_plan_id_check',
      sql`${table.planId} IS NULL OR ${table.planId} IN ('plus', 'pro', 'max')`,
    ),
    check(
      'payment_transactions_amount_bdt_check',
      sql`${table.amountBdt} IS NULL OR ${table.amountBdt} > 0`,
    ),
    index('payment_transactions_user_idx').on(table.userId),
    index('payment_transactions_status_idx').on(table.status, table.createdAt),
  ],
);

export type PaymentTransaction = typeof paymentTransactions.$inferSelect;
export type NewPaymentTransaction = typeof paymentTransactions.$inferInsert;
