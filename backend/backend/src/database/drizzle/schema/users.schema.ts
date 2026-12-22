import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  uuid,
  varchar,
  timestamp,
  text,
  jsonb,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['user', 'admin']);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),

  email: varchar('email', {
    length: 320,
  })
    .notNull()
    .unique(),

  name: varchar('name', {
    length: 255,
  }),
  workspaceName: varchar('workspace_name', { length: 120 }),
  preferences: jsonb('preferences').$type<Record<string, unknown>>().notNull().default({}),

  passwordHash: text('password_hash'),
  googleId: varchar('google_id', {length: 255,}).unique(),
  role: userRoleEnum('role').notNull().default('user'),
  isVerified: boolean('is_verified').notNull().default(false),
  verificationToken: text('verification_token'),
  verificationTokenExpiresAt: timestamp('verification_token_expires_at'),
  resetToken: text('reset_token'),
  resetTokenExpiresAt: timestamp('reset_token_expires_at'),
  refreshTokenHash: text('refresh_token_hash'),
  tokenVersion: integer('token_version').notNull().default(0),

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
});

// Type inference
export type User = typeof users.$inferSelect;

export type NewUser = typeof users.$inferInsert;
