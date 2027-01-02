import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, asc, count, desc, eq, gte, inArray, sql, sum } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import { ttsGenerations, usageLedger } from '../db/schema.js';
import { ModelsService } from '../models/models.service.js';
import { resolvePagination, toPaginated } from '../common/utils/pagination.js';
import {
  FREE_MONTHLY_CREDITS,
  PAYMENT_PLANS,
} from '../billing/plan-catalog.js';
import type { UsageHistoryQueryDto } from './dto/usage-history-query.dto.js';
import type { EstimateUsageQueryDto } from './dto/estimate-usage-query.dto.js';

const PLAN_BY_RANK = [
  { id: 'free', name: 'Free' },
  { id: 'plus', name: 'Plus' },
  { id: 'pro', name: 'Pro' },
  { id: 'max', name: 'Max' },
] as const;

/**
 * Credits model: 1 credit = 1 character of input text.
 * Every user gets USAGE_MONTHLY_CREDITS per calendar month (UTC), plus any
 * "grant" rows in the ledger. Paid plans come from manually approved payments (grant rows).
 */
@Injectable()
export class UsageService {
  constructor(
    private readonly database: DatabaseService,
    private configService: ConfigService,
    private modelsService: ModelsService,
  ) {}

  async getSummary(
    userId: string,
    // transaction-এর ভেতর থেকে ডাকলে একই connection ব্যবহার হবে
    db: Pick<DatabaseService['db'], 'select'> = this.database.db,
  ) {
    const { start, reset } = this.currentPeriod();

    // Net credits spent this month (negative deltas = spending, refunds are positive).
    const [spent] = await db
      .select({ net: sum(usageLedger.creditsDelta) })
      .from(usageLedger)
      .where(
        and(
          eq(usageLedger.userId, userId),
          gte(usageLedger.createdAt, start),
          inArray(usageLedger.type, ['tts_generation', 'refund', 'adjustment']),
        ),
      );

    const [granted] = await db
      .select({
        // Highest purchased tier determines the displayed plan; all grant rows
        // contribute credits because each verified payment is a separate purchase.
        planRank: sql<number>`coalesce(max(case
          when ${usageLedger.description} like 'Max plan %' then 3
          when ${usageLedger.description} like 'Pro plan %' then 2
          when ${usageLedger.description} like 'Plus plan %' then 1
          else 0 end), 0)`,
        grantedCredits: sql<number>`coalesce(sum(${usageLedger.creditsDelta}), 0)`,
      })
      .from(usageLedger)
      .where(
        and(
          eq(usageLedger.userId, userId),
          gte(usageLedger.createdAt, start),
          eq(usageLedger.type, 'grant'),
        ),
      );

    const [chars] = await db
      .select({ total: sum(usageLedger.characters) })
      .from(usageLedger)
      .where(
        and(
          eq(usageLedger.userId, userId),
          gte(usageLedger.createdAt, start),
          eq(usageLedger.type, 'tts_generation'),
          eq(usageLedger.status, 'settled'),
        ),
      );

    // Generations still running are "pending": reserved but not yet charged.
    const [pending] = await db
      .select({
        total: sql<string>`coalesce(sum(char_length(${ttsGenerations.text})), 0)`,
      })
      .from(ttsGenerations)
      .where(
        and(
          eq(ttsGenerations.userId, userId),
          inArray(ttsGenerations.status, ['queued', 'processing']),
        ),
      );

    const plan = PLAN_BY_RANK[Number(granted?.planRank ?? 0)] ?? PLAN_BY_RANK[0];
    const creditsLimit =
      plan.id === 'free'
        ? this.monthlyCredits()
        : Number(granted?.grantedCredits ?? 0);
    const creditsUsed = Math.max(0, -Number(spent?.net ?? 0));
    const pendingCredits = Number(pending?.total ?? 0);

    return {
      planId: plan.id,
      planName: plan.name,
      creditsRemaining: Math.max(0, creditsLimit - creditsUsed - pendingCredits),
      creditsUsed,
      creditsLimit,
      charactersUsedThisMonth: Number(chars?.total ?? 0),
      charactersLimit: creditsLimit,
      pendingCredits,
      resetAt: reset.toISOString(),
      resetTimezone: 'UTC',
    };
  }

  async getHistory(userId: string, query: UsageHistoryQueryDto) {
    const { page, limit, offset } = resolvePagination(query.page, query.limit);

    const where = and(
      eq(usageLedger.userId, userId),
      query.type ? eq(usageLedger.type, query.type) : undefined,
    );

    const [{ total }] = await this.database.db
      .select({ total: count() })
      .from(usageLedger)
      .where(where);

    const rows = await this.database.db
      .select()
      .from(usageLedger)
      .where(where)
      .orderBy(
        query.sort === 'created_asc'
          ? asc(usageLedger.createdAt)
          : desc(usageLedger.createdAt),
      )
      .limit(limit)
      .offset(offset);

    return toPaginated(
      rows.map((row) => ({
        id: row.id,
        type: row.type,
        status: row.status,
        creditsDelta: row.creditsDelta,
        characters: row.characters,
        description: row.description,
        generationId: row.generationId ?? undefined,
        createdAt: row.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
    );
  }

  async estimate(userId: string, query: EstimateUsageQueryDto) {
    // Throws 404 if the model id is unknown.
    this.modelsService.findOne(query.modelId);

    const characterCount = query.text.trim().length;
    const summary = await this.getSummary(userId);

    return {
      characterCount,
      estimatedCredits: characterCount,
      sufficientCredits: summary.creditsRemaining >= characterCount,
      creditsRemaining: summary.creditsRemaining,
    };
  }

  /** Called by TtsService after audio was generated successfully. */
  async recordGeneration(
    userId: string,
    generationId: string,
    characters: number,
    description: string,
  ) {
    await this.database.db.insert(usageLedger).values({
      userId,
      generationId,
      type: 'tts_generation',
      status: 'settled',
      creditsDelta: -characters,
      characters,
      description,
    });
  }

  private monthlyCredits(): number {
    const value = Number(this.configService.get('USAGE_MONTHLY_CREDITS'));

    return Number.isFinite(value) && value > 0 ? value : FREE_MONTHLY_CREDITS;
  }

  /** Current calendar month in UTC: [start, reset). */
  private currentPeriod() {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const reset = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
    );

    return { start, reset };
  }
}
