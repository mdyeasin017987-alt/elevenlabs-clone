import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  uuid,
  integer,
  real,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

import { users } from './users.schema.js';

export const taskStatusEnum = pgEnum('task_status', [
  'todo',
  'in_progress',
  'done',
]);

export const tasks = pgTable('tasks', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  status: taskStatusEnum('status').notNull().default('todo'),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Text-to-speech (ElevenLabs-clone) tables
// ---------------------------------------------------------------------------

export const ttsGenerationStatusEnum = pgEnum('tts_generation_status', [
  'queued',
  'processing',
  'completed',
  'failed',
  'cancelled',
]);

export const ttsGenerations = pgTable(
  'tts_generations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title'),
    text: text('text').notNull(),
    voiceId: text('voice_id').notNull(),
    voiceName: text('voice_name').notNull(),
    modelId: text('model_id').notNull(),
    modelName: text('model_name').notNull(),
    languageCode: text('language_code').notNull(),
    outputFormat: text('output_format').notNull().default('wav'),
    status: ttsGenerationStatusEnum('status').notNull().default('queued'),
    settings: jsonb('settings'),
    audioPath: text('audio_path'),
    durationSeconds: real('duration_seconds'),
    fileSizeBytes: integer('file_size_bytes'),
    creditsCharged: integer('credits_charged').notNull().default(0),
    errorCode: text('error_code'),
    errorMessage: text('error_message'),
    idempotencyKey: text('idempotency_key'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  (table) => [
    uniqueIndex('tts_generations_user_idempotency_idx').on(
      table.userId,
      table.idempotencyKey,
    ),
  ],
);

export const usageLedger = pgTable('usage_ledger', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  generationId: uuid('generation_id').references(() => ttsGenerations.id, {
    onDelete: 'set null',
  }),
  type: text('type').notNull(), // 'tts_generation' | 'refund' | 'grant' | 'adjustment'
  status: text('status').notNull().default('settled'), // 'pending' | 'settled' | 'refunded'
  creditsDelta: integer('credits_delta').notNull(),
  characters: integer('characters').notNull().default(0),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const billingPayments = pgTable(
  'billing_payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: text('order_id').notNull().unique(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    planId: text('plan_id').notNull(),
    amountBdt: integer('amount_bdt').notNull(),
    status: text('status').notNull().default('pending'),
    trxId: text('trx_id').unique(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
  },
  (table) => [index('billing_payments_user_created_idx').on(table.userId, table.createdAt)],
);

export const billingSubscriptions = pgTable(
  'billing_subscriptions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' })
      .unique(),
    planId: text('plan_id').notNull(),
    currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('billing_subscriptions_period_end_idx').on(table.currentPeriodEnd)],
);

// One row per signed-in device. Deleting a row signs out only that device.
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    refreshTokenHash: text('refresh_token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
);

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type TtsGeneration = typeof ttsGenerations.$inferSelect;
export type NewTtsGeneration = typeof ttsGenerations.$inferInsert;
export type UsageLedgerEntry = typeof usageLedger.$inferSelect;
export type NewUsageLedgerEntry = typeof usageLedger.$inferInsert;
