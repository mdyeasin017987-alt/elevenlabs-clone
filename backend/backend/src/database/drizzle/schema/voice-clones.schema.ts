import {
  pgEnum,
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  real,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

import { users } from './users.schema.js';

export const voiceCloneStatusEnum = pgEnum('voice_clone_status', [
  'pending',
  'registering',
  'ready',
  'failed',
  'deleting',
]);

export const voiceClones = pgTable(
  'voice_clones',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    // Stable ID passed to Maya3.
    providerVoiceId: varchar('provider_voice_id', {
      length: 64,
    })
      .notNull()
      .unique(),

    name: varchar('name', {
      length: 100,
    }).notNull(),

    languageCode: varchar('language_code', {
      length: 10,
    }).notNull(),

    // Private R2 object key. Never expose a public URL.
    referenceAudioPath: text('reference_audio_path').notNull(),

    referenceText: text('reference_text').notNull(),

    mode: varchar('mode', {
      length: 20,
    })
      .notNull()
      .default('icl_spk'),

    referenceDurationSeconds: real('reference_duration_seconds'),

    consentConfirmedAt: timestamp('consent_confirmed_at', {
      withTimezone: true,
    }).notNull(),

    status: voiceCloneStatusEnum('status')
      .notNull()
      .default('pending'),

    failureReason: text('failure_reason'),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp('updated_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('voice_clones_user_id_idx').on(table.userId),

    index('voice_clones_user_status_idx').on(
      table.userId,
      table.status,
    ),

    index('voice_clones_created_at_idx').on(
      table.createdAt,
    ),

    uniqueIndex('voice_clones_provider_voice_id_idx').on(
      table.providerVoiceId,
    ),
  ],
);

export type VoiceClone = typeof voiceClones.$inferSelect;
export type NewVoiceClone = typeof voiceClones.$inferInsert;
