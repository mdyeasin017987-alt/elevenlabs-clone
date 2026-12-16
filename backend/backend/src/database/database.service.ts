import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from '../database/drizzle/schema/Index.js';

@Injectable()
export class DatabaseService
  implements OnModuleInit, OnApplicationShutdown
{
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool;

  readonly db: NodePgDatabase<typeof schema>;

  constructor(private readonly config: ConfigService) {
    const connectionString =
      this.config.getOrThrow<string>('DATABASE_URL');

    this.pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
    });

    this.pool.on('error', (error: Error) => {
      this.logger.error('Unexpected PostgreSQL pool error', error.stack);
    });

    this.db = drizzle({
      client: this.pool,
      schema,
    });
  }

  async onModuleInit(): Promise<void> {
    await this.pool.query('SELECT 1');
    this.logger.log('Connected to Neon PostgreSQL successfully');
  }
  
  async checkConnection(): Promise<boolean> {
  await this.pool.query('SELECT 1');
  return true;
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
    this.logger.log('PostgreSQL connection pool closed');
  }
}
