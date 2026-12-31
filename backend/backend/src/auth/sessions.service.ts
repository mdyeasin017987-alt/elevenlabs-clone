import { Injectable } from '@nestjs/common';
import { and, eq, lt } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import { sessions } from '../db/schema.js';
import { REFRESH_COOKIE_MAX_AGE_MS } from './auth.cookies.js';

@Injectable()
export class SessionsService {
  constructor(private readonly database: DatabaseService) {}

  async create(id: string, userId: string, refreshTokenHash: string) {
    // Clear this user's dead sessions so the table does not grow forever.
    await this.database.db
      .delete(sessions)
      .where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())));
    await this.database.db
      .insert(sessions)
      .values({ id, userId, refreshTokenHash, expiresAt: this.expiry() });
  }

  /** Swaps the token hash only if the old one is still current. */
  async rotate(id: string, userId: string, oldHash: string, newHash: string) {
    const rows = await this.database.db
      .update(sessions)
      .set({ refreshTokenHash: newHash, expiresAt: this.expiry() })
      .where(
        and(
          eq(sessions.id, id),
          eq(sessions.userId, userId),
          eq(sessions.refreshTokenHash, oldHash),
        ),
      )
      .returning({ id: sessions.id });
    return rows.length === 1;
  }

  async exists(id: string, userId: string) {
    const rows = await this.database.db
      .select({ id: sessions.id })
      .from(sessions)
      .where(and(eq(sessions.id, id), eq(sessions.userId, userId)))
      .limit(1);
    return rows.length === 1;
  }

  async revoke(id: string, userId: string, refreshTokenHash: string) {
    await this.database.db
      .delete(sessions)
      .where(
        and(
          eq(sessions.id, id),
          eq(sessions.userId, userId),
          eq(sessions.refreshTokenHash, refreshTokenHash),
        ),
      );
  }

  private expiry() {
    return new Date(Date.now() + REFRESH_COOKIE_MAX_AGE_MS);
  }
}
