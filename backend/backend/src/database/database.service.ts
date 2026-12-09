
import {
  Injectable,
  Logger,
  OnModuleInit,
  OnApplicationShutdown,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { Pool } from 'pg';

import { drizzle } from 'drizzle-orm/node-postgres';

import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import * as schema from './drizzle/schema';

@Injectable()
export class DatabaseService
  implements OnModuleInit, OnApplicationShutdown
{
  private readonly logger = new Logger(DatabaseService.name);

  private readonly pool: Pool;

  readonly db: NodePgDatabase<typeof schema>;

  constructor(
    private readonly config: ConfigService,
  ) {
    const connectionString =
      this.config.getOrThrow<string>('DATABASE_URL');

    this.pool = new Pool({
      connectionString,

      max: 5,

      idleTimeoutMillis: 30_000,

      connectionTimeoutMillis: 10_000,

      keepAlive: true,
    });

    this.db = drizzle({
      client: this.pool,
      schema,
    });

    this.pool.on('error', (error) => {
      this.logger.error(
        'Unexpected PostgreSQL pool error',
        error.stack,
      );
    });
  }

  async onModuleInit(): Promise<void> {
    await this.pool.query('SELECT 1');

    this.logger.log(
      'Database connected successfully',
    );
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();

    this.logger.log(
      'Database connection pool closed',
    );
  }
}
