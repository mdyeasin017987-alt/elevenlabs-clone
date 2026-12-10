import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, asc, count, desc, eq, gte, inArray, sql, sum } from 'drizzle-orm';
import { db } from 'src/db';
import { ttsGenerations, usageLedger } from 'src/db/schema';
import { ModelsService } from 'src/models/models.service';
import { resolvePagination, toPaginated } from 'src/common/utils/pagination';
import type { UsageHistoryQueryDto } from './dto/usage-history-query.dto';
import type { EstimateUsageQueryDto } from './dto/estimate-usage-query.dto';

/**
 * Credits model: 1 credit = 1 character of input text.
 * Every user gets USAGE_MONTHLY_CREDITS per calendar month (UTC), plus any
 * "grant" rows in the ledger. There is no billing yet, so only one plan exists.
 */
@Injectable()
export class UsageService {
  constructor(
    private configService: ConfigService,
    private modelsService: ModelsService,
  ) {}

  async getSummary(userId: string) {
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
      .select({ total: sum(usageLedger.creditsDelta) })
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

    const creditsLimit = this.monthlyCredits() + Number(granted?.total ?? 0);
    const creditsUsed = Math.max(0, -Number(spent?.net ?? 0));
    const pendingCredits = Number(pending?.total ?? 0);

    return {
      planId: 'free',
      planName: 'Free',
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

    const [{ total }] = await db
      .select({ total: count() })
      .from(usageLedger)
      .where(where);

    const rows = await db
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
    await db.insert(usageLedger).values({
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

    return Number.isFinite(value) && value > 0 ? value : 10000;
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
