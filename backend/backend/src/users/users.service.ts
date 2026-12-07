import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE } from '../drizzle/drizzle.provider.js';
import type { DrizzleDB } from '../drizzle/drizzle.provider.js';
import { users } from '../drizzle/users.schema.js';

@Injectable()
export class UsersService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async createUser(username: string, email: string, password: string) {
    const [created] = await this.db
      .insert(users)
      .values({ username, email, password })
      .returning();
    return created;
  }

  async findAll() {
    return this.db.select().from(users);
  }

  async findByEmail(email: string) {
    return this.db.query.users.findFirst({
      where: eq(users.email, email),
    });
  }
}