import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { users, userSessions } from '../db/schema.js'
import { and, eq, lt, sql } from 'drizzle-orm';
import type { NewUser } from '../db/schema.js';

@Injectable()
export class UsersService {
  constructor(private readonly database: DatabaseService) {}

  async findByVerificationToken(token: string) {
    return this.database.db.query.users.findFirst({
      where: eq(users.verificationToken, token),
    });
  }

  async findByGoogleId(googleId: string) {
  return this.database.db.query.users.findFirst({
    where: eq(users.googleId, googleId),
  });
  }

  async findByResetToken(token: string) {
    return this.database.db.query.users.findFirst({
      where: eq(users.resetToken, token),
    });
  }

  async findByEmail(email: string) {
    return this.database.db.query.users.findFirst({
            where: sql`lower(${users.email}) = ${email.trim().toLowerCase()}`,
    });
  }

  async findById(id: string) {
    return this.database.db.query.users.findFirst({
      where: eq(users.id, id),
    });
  }

  async create(data: NewUser) {
    const [user] = await this.database.db
      .insert(users)
      .values({ ...data, email: data.email.trim().toLowerCase() })
      .returning();
    return user;
  }

  async update(id: string, data: Partial<typeof users.$inferInsert>) {
    const [user] = await this.database.db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async addSession(session: typeof userSessions.$inferInsert) {
    await this.database.db
      .delete(userSessions)
      .where(and(eq(userSessions.userId, session.userId), lt(userSessions.expiresAt, new Date())));
    await this.database.db.insert(userSessions).values(session);
  }

  /** Swaps the token hash only if the old one still matches, so a token works once. */
  async rotateSession(id: string, oldHash: string, tokenHash: string, expiresAt: Date) {
    const rows = await this.database.db
      .update(userSessions)
      .set({ tokenHash, expiresAt })
      .where(and(eq(userSessions.id, id), eq(userSessions.tokenHash, oldHash)))
      .returning({ id: userSessions.id });
    return rows.length > 0;
  }

  async findSession(id: string) {
    const [session] = await this.database.db
      .select()
      .from(userSessions)
      .where(eq(userSessions.id, id));
    return session;
  }

  async deleteSession(id: string, tokenHash: string) {
    await this.database.db
      .delete(userSessions)
      .where(and(eq(userSessions.id, id), eq(userSessions.tokenHash, tokenHash)));
  }

  async findAll() {
    return this.database.db.query.users.findMany();
  }

  async delete(id: string) {
    await this.database.db.delete(users).where(eq(users.id, id));
  }
}
