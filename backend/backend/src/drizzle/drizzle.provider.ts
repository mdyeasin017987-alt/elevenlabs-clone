import { neon } from '@neondatabase/serverless';
import { drizzle, NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { ConfigService } from '@nestjs/config';
import * as schema from './users.schema.js';

export const DRIZZLE = Symbol('DRIZZLE');
export type DrizzleDB = NeonHttpDatabase<typeof schema>;

export const drizzleProvider = {
  provide: DRIZZLE,
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => {
    const databaseUrl = configService.getOrThrow<string>('DATABASE_URL');
    const sql = neon(databaseUrl);
    return drizzle(sql, { schema });
  },
};