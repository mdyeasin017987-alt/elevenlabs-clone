import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, count, desc, eq, gte, ilike, lt, lte, ne, or } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import { ttsGenerations } from '../db/schema.js';
import type { TtsGeneration } from '../db/schema.js';
import {
  escapeLike,
  resolvePagination,
  toPaginated,
} from '../common/utils/pagination.js';
import { AudioStorageService } from '../tts/audio-storage.service.js';
import { TtsService } from '../tts/tts.service.js';
import type { ListHistoryQueryDto } from './dto/list-history-query.dto.js';

@Injectable()
export class HistoryService {
  constructor(
    private readonly database: DatabaseService,
    private audioStorage: AudioStorageService,
    private ttsService: TtsService,
  ) {}

  async list(userId: string, query: ListHistoryQueryDto) {
    const { page, limit, offset } = resolvePagination(query.page, query.limit);

    const search = query.q?.trim();
    const pattern = search ? `%${escapeLike(search)}%` : undefined;

    const where = and(
      eq(ttsGenerations.userId, userId),
      query.voiceId ? eq(ttsGenerations.voiceId, query.voiceId) : undefined,
      query.status && query.status !== 'all'
        ? eq(ttsGenerations.status, query.status)
        : undefined,
      query.from ? gte(ttsGenerations.createdAt, new Date(query.from)) : undefined,
      query.to ? lte(ttsGenerations.createdAt, new Date(query.to)) : undefined,
      pattern
        ? or(
            ilike(ttsGenerations.text, pattern),
            ilike(ttsGenerations.title, pattern),
            ilike(ttsGenerations.voiceName, pattern),
            ilike(ttsGenerations.modelName, pattern),
          )
        : undefined,
    );

    const [{ total }] = await this.database.db
      .select({ total: count() })
      .from(ttsGenerations)
      .where(where);

    const rows = await this.database.db
      .select({ generation: ttsGenerations })
      .from(ttsGenerations)
      .where(where)
      .orderBy(
        query.sort === 'created_asc'
          ? asc(ttsGenerations.createdAt)
          : desc(ttsGenerations.createdAt),
      )
      .limit(limit)
      .offset(offset);

    return toPaginated(
      rows.map((row) => this.toItem(row.generation)),
      total,
      page,
      limit,
    );
  }

  async findOne(userId: string, id: string) {
    const [row] = await this.database.db
      .select({ generation: ttsGenerations })
      .from(ttsGenerations)
      .where(and(eq(ttsGenerations.id, id), eq(ttsGenerations.userId, userId)));

    if (!row) throw new NotFoundException('History item not found');

    return this.toItem(row.generation);
  }

  async remove(userId: string, id: string) {
    const generation = await this.database.db.query.ttsGenerations.findFirst({
      where: and(eq(ttsGenerations.id, id), eq(ttsGenerations.userId, userId)),
    });

    if (!generation) throw new NotFoundException('History item not found');

    // One conditional delete, so a worker cannot start between check and delete.
    // A row stuck in 'processing' for 30 minutes (crashed worker) may be deleted.
    const deleted = await this.database.db
      .delete(ttsGenerations)
      .where(
        and(
          eq(ttsGenerations.id, id),
          or(
            ne(ttsGenerations.status, 'processing'),
            lt(ttsGenerations.updatedAt, new Date(Date.now() - 30 * 60_000)),
          ),
        ),
      )
      .returning({ id: ttsGenerations.id });

    if (!deleted.length) {
      throw new ConflictException(
        'This audio is still being generated. Try again when it finishes.',
      );
    }
    await this.audioStorage.remove(generation.audioPath);

    return { message: 'History item deleted successfully' };
  }

  private toItem(row: TtsGeneration) {
    const completed = row.status === 'completed' && !!row.audioPath;
    const title =
      row.title ?? (row.text.length > 40 ? `${row.text.slice(0, 40)}…` : row.text);

    return {
      id: row.id,
      generationId: row.id,
      title,
      textPreview: row.text.length > 120 ? `${row.text.slice(0, 120)}…` : row.text,
      fullText: row.text,
      voiceId: row.voiceId,
      voiceName: row.voiceName,
      modelId: row.modelId,
      modelName: row.modelName,
      languageCode: row.languageCode,
      status: row.status,
      outputFormat: row.outputFormat,
      durationSeconds: row.durationSeconds ?? undefined,
      audioUrl: completed ? this.ttsService.audioUrl(row.id) : undefined,
      canDownload: completed,
      creditsCharged: row.creditsCharged,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
