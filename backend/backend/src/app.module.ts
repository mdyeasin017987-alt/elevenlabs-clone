import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { z } from 'zod';
import { QueueModule } from './infrastructure/queue/queue.module.js';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module.js';
import { AuthModule } from './auth/auth.module.js';
import { SessionsModule } from './auth/sessions.module.js';
import { HistoryModule } from './history/history.module.js';
import { ModelsModule } from './models/models.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { TtsModule } from './tts/tts.module.js';
import { UsageModule } from './usage/usage.module.js';
import { UsersModule } from './users/users.module.js';
import { VoicesModule } from './voices/voices.module.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { HealthController } from './health/health.controller.js';
import { BillingModule } from './billing/billing.module.js';
import { SentryModule } from '@sentry/nestjs/setup';
import { BullModule } from '@nestjs/bullmq'
import { ObserveModule, observeOptions } from './observability/observe.js';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { DEFAULT_COOKIE_SAME_SITE } from './auth/auth.cookies.js';

const emptyToUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema);

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'staging', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  RESEND_API_KEY: z.string().min(1),
  APP_URL: z.string().url(),
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
  GOOGLE_CLIENT_ID: emptyToUndefined(z.string().min(1).optional()),
  GOOGLE_CLIENT_SECRET: emptyToUndefined(z.string().min(1).optional()),
  GOOGLE_CALLBACK_URL: emptyToUndefined(z.string().url().optional()),
  FRONTEND_URL: z.string().url(),
  EMAIL_FROM: emptyToUndefined(z.string().min(3).optional()),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default(DEFAULT_COOKIE_SAME_SITE),
  COOKIE_DOMAIN: emptyToUndefined(z.string().optional()),
  TRUST_PROXY: emptyToUndefined(z.string().optional()),
  REDIS_HOST: z.string().min(1).default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_TLS: z.enum(['true', 'false']).optional(),
  REDIS_PASSWORD: emptyToUndefined(z.string().optional()),
  DATABASE_URL: z
    .string()
    .url()
    .refine((value) => value.startsWith('postgresql://'), {
      message: 'DATABASE_URL must be a PostgreSQL connection URL',
    }),
  XELPAY_SECRET_KEY: emptyToUndefined(z.string().min(1).optional()),
  XELPAY_WEBHOOK_SECRET: emptyToUndefined(z.string().min(1).optional()),
  XELPAY_CREATOR_AMOUNT_BDT: emptyToUndefined(
    z.coerce.number().int().positive().optional(),
  ),
  XELPAY_PRO_AMOUNT_BDT: emptyToUndefined(
    z.coerce.number().int().positive().optional(),
  ),
  SENTRY_DSN: emptyToUndefined(z.string().url().optional()),
}).passthrough();

@Module({
  imports: [
    // Keep first: it must shut down after BullMQ so job telemetry is sent.
    ObserveModule.forRoot(observeOptions()),
    BullModule.forRootAsync({
      useFactory: () => {
        const host = process.env.REDIS_HOST ?? '127.0.0.1';
        const useTls =
          process.env.REDIS_TLS === undefined
            ? !['localhost', '127.0.0.1', '::1'].includes(host)
            : process.env.REDIS_TLS === 'true';

        return {
          connection: {
            host,
            port: Number(process.env.REDIS_PORT ?? 6379),
            password: process.env.REDIS_PASSWORD || undefined,
            ...(useTls ? { tls: {} } : {}),
            keepAlive: 10000,           // Keeps idle TCP connections alive
            maxRetriesPerRequest: null, // Required by BullMQ
            enableReadyCheck: false,
          },
        };
      },
    }),
ConfigModule.forRoot({
  isGlobal: true,
  validate: (config) => environmentSchema.parse(config),
}),
  SentryModule.forRoot(),
  DatabaseModule,
  SessionsModule,
  ThrottlerModule.forRoot([{ ttl: 60_000, limit: 20 }]),
  JwtModule.register({ global: true }),
  UsersModule,
  AuthModule,
  TasksModule,
  AdminModule,
  ModelsModule,
  VoicesModule,
  UsageModule,
  TtsModule,
  HistoryModule,
  BillingModule,
  ],
controllers: [AppController, HealthController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('{*path}');
  }
}
