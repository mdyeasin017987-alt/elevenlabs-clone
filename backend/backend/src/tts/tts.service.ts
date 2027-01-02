
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { TracerService } from '@nestjs/observe';
import type { Queue } from 'bullmq';
import { and, eq, inArray, lt, sql } from 'drizzle-orm';

import { VoiceClonesService } from '../voices/voice-clones.service.js';
import { DatabaseService } from '../database/database.service.js';
import { ttsGenerations, usageLedger } from '../db/schema.js';
import type { TtsGeneration, User } from '../db/schema.js';
import { ModelsService } from '../models/models.service.js';
import { VoicesService } from '../voices/voices.service.js';
import { UsageService } from '../usage/usage.service.js';
import { Maya3Service } from './maya3.service.js';
import { FishAudioService } from './providers/fish-audio.service.js';
import { AudioStorageService } from './audio-storage.service.js';
import { getWavDurationSeconds } from './wav.util.js';
import type { CreateTtsGenerationDto } from './dto/create-tts-generation.dto.js';

const TTS_QUEUE_NAME = 'audio';
const TTS_GENERATE_JOB = 'generate-audio';

interface GenerateTtsJobData {
  generationId: string;
}

@Injectable()
export class TtsService {
  private readonly logger = new Logger(TtsService.name);

  constructor(
    private readonly voiceClonesService: VoiceClonesService,
    private readonly database: DatabaseService,
    private readonly configService: ConfigService,
    private readonly modelsService: ModelsService,
    private readonly voicesService: VoicesService,
    private readonly usageService: UsageService,
    private readonly maya3Service: Maya3Service,
    private readonly fishAudioService: FishAudioService,
    private readonly audioStorage: AudioStorageService,
    private readonly tracer: TracerService,
    @InjectQueue(TTS_QUEUE_NAME)
    private readonly ttsQueue: Queue<GenerateTtsJobData>,
  ) {}

  /**
   * Creates a generation record and enqueues it.
   * Credits are reserved by queued/processing rows and charged only after success.
   */
  async create(user: User, dto: CreateTtsGenerationDto) {
    if (dto.idempotencyKey) {
      const existing = await this.database.db.query.ttsGenerations.findFirst({
        where: and(
          eq(ttsGenerations.userId, user.id),
          eq(ttsGenerations.idempotencyKey, dto.idempotencyKey),
        ),
      });

      if (existing) {
        if (existing.status === 'queued') {
          await this.enqueueGeneration(existing.id);
        }

        return this.toResponse(existing);
      }
    }

    const model = this.modelsService.findOne(dto.modelId);

    // Resolve either a public catalogue voice or an owned custom clone.
    let voiceId: string;
    let voiceName: string;
    let supportedModelIds: string[];

    try {
      const catalogVoice = this.voicesService.findEntry(dto.voiceId);

      voiceId = catalogVoice.id;
      voiceName = catalogVoice.name;
      supportedModelIds = catalogVoice.supportedModelIds;
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }

      const customVoice = await this.voiceClonesService.resolveForTts(
        user.id,
        dto.voiceId,
      );

      voiceId = customVoice.id;
      voiceName = customVoice.name;
      supportedModelIds = [...customVoice.supportedModelIds];
    }

    const text = dto.text.trim();

    if (model.status !== 'available' && model.status !== 'beta') {
      throw new BadRequestException(
        `${model.name} is not available right now`,
      );
    }

    if (!supportedModelIds.includes(model.id)) {
      throw new BadRequestException(
        `${voiceName} cannot be used with ${model.name}`,
      );
    }

    if (!model.supportedLanguages.includes(dto.languageCode)) {
      throw new BadRequestException(
        `${model.name} does not support ${dto.languageCode}`,
      );
    }

    if (!model.supportedOutputFormats.includes(dto.outputFormat)) {
      throw new BadRequestException(
        `${model.name} supports these formats only: ${model.supportedOutputFormats.join(', ')}`,
      );
    }

    if (!text) {
      throw new BadRequestException('Text must not be empty');
    }

    if (text.length > model.maxInputLength) {
      throw new BadRequestException(
        `Text exceeds the ${model.maxInputLength} character limit for ${model.name}`,
      );
    }

    const reservation = await this.database.db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`,
      );

      if (dto.idempotencyKey) {
        const [existing] = await tx
          .select()
          .from(ttsGenerations)
          .where(
            and(
              eq(ttsGenerations.userId, user.id),
              eq(ttsGenerations.idempotencyKey, dto.idempotencyKey),
            ),
          )
          .limit(1);

        if (existing) {
          return { generation: existing, created: false };
        }
      }

      // Release stale reservations left by a crashed worker/server.
      await tx
        .update(ttsGenerations)
        .set({
          status: 'failed',
          errorCode: 'GENERATION_INTERRUPTED',
          errorMessage: 'Generation was interrupted. Please try again.',
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(ttsGenerations.userId, user.id),
            inArray(ttsGenerations.status, ['queued', 'processing']),
            lt(
              ttsGenerations.updatedAt,
              new Date(Date.now() - 30 * 60_000),
            ),
          ),
        );

      const usage = await this.usageService.getSummary(user.id, tx);

      if (usage.creditsRemaining < text.length) {
        throw new HttpException(
          `Insufficient credits: need ${text.length}, remaining ${usage.creditsRemaining}`,
          HttpStatus.PAYMENT_REQUIRED,
        );
      }

      const [created] = await tx
        .insert(ttsGenerations)
        .values({
          userId: user.id,
          title: dto.title ?? null,
          text,
          voiceId,
          voiceName,
          modelId: model.id,
          modelName: model.name,
          languageCode: dto.languageCode,
          outputFormat: dto.outputFormat,
          status: 'queued',
          settings: dto.settings ?? null,
          idempotencyKey: dto.idempotencyKey ?? null,
        })
        .returning();

      return { generation: created, created: true };
    });

    if (!reservation.created) {
      if (reservation.generation.status === 'queued') {
        await this.enqueueGeneration(reservation.generation.id);
      }

      return this.toResponse(reservation.generation);
    }

    try {
      await this.enqueueGeneration(reservation.generation.id);
    } catch (error) {
      this.logger.error(
        `Could not enqueue TTS generation ${reservation.generation.id}`,
        error instanceof Error ? error.stack : String(error),
      );

      await this.database.db
        .update(ttsGenerations)
        .set({
          status: 'failed',
          errorCode: 'QUEUE_UNAVAILABLE',
          errorMessage:
            'The generation queue is temporarily unavailable. Please try again.',
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(ttsGenerations.id, reservation.generation.id),
            eq(ttsGenerations.status, 'queued'),
          ),
        );

      throw new ServiceUnavailableException(
        'The generation queue is temporarily unavailable. Please try again.',
      );
    }

    return this.toResponse(reservation.generation);
  }

  /**
   * Called by the BullMQ processor.
   * The conditional update prevents two workers from claiming the same row.
   */
  async processGeneration(generationId: string): Promise<void> {
    const [generation] = await this.database.db
      .select()
      .from(ttsGenerations)
      .where(eq(ttsGenerations.id, generationId))
      .limit(1);

    if (
      !generation ||
      !['queued', 'processing'].includes(generation.status)
    ) {
      return;
    }

    const [claimed] = await this.database.db
      .update(ttsGenerations)
      .set({
        status: 'processing',
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(ttsGenerations.id, generationId),
          inArray(ttsGenerations.status, ['queued', 'processing']),
        ),
      )
      .returning();

    if (!claimed) {
      return;
    }

    await this.runGeneration(claimed);
  }

  async findOne(userId: string, id: string) {
    return this.toResponse(await this.findOwned(userId, id));
  }

  async getAudio(userId: string, id: string) {
    const generation = await this.findOwned(userId, id);

    if (generation.status !== 'completed' || !generation.audioPath) {
      throw new NotFoundException(
        'Audio is not available for this generation',
      );
    }

    return this.buildAudioAsset(generation);
  }

  async openAudioFile(userId: string, id: string) {
    const generation = await this.findOwned(userId, id);

    if (generation.status !== 'completed' || !generation.audioPath) {
      throw new NotFoundException(
        'Audio is not available for this generation',
      );
    }

    try {
      const { stream, size } = await this.audioStorage.openStream(
        generation.audioPath,
      );

      return {
        stream,
        size,
        mimeType: this.mimeTypeFor(generation.outputFormat),
        filename: this.filenameFor(generation),
      };
    } catch {
      throw new NotFoundException('Audio file is missing on the server');
    }
  }

  async cancel(userId: string, id: string) {
    await this.findOwned(userId, id);

    const [cancelled] = await this.database.db
      .update(ttsGenerations)
      .set({
        status: 'cancelled',
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(ttsGenerations.id, id),
          eq(ttsGenerations.userId, userId),
          eq(ttsGenerations.status, 'queued'),
        ),
      )
      .returning();

    if (cancelled) {
      try {
        const job = await this.ttsQueue.getJob(id);

        if (job) {
          const state = await job.getState();

          if (state === 'waiting' || state === 'delayed') {
            await job.remove();
          }
        }
      } catch (error) {
        this.logger.warn(
          `Could not remove cancelled TTS job ${id} from the queue`,
          error instanceof Error ? error.message : String(error),
        );
      }
    }

    const result = cancelled ?? (await this.findOwned(userId, id));

    if (result.status === 'processing') {
      throw new ConflictException(
        'Generation has already started and cannot be cancelled',
      );
    }

    return this.toResponse(result);
  }

  private async enqueueGeneration(generationId: string): Promise<void> {
    await this.ttsQueue.add(
      TTS_GENERATE_JOB,
      { generationId },
      {
        jobId: generationId,
        attempts: 1,
        removeOnComplete: { age: 24 * 60 * 60 },
        removeOnFail: { age: 7 * 24 * 60 * 60 },
      },
    );
  }

  /**
   * Generates audio and atomically completes + charges the generation.
   * Failures are stored on the generation row and are not charged.
   */
  private async runGeneration(generation: TtsGeneration): Promise<void> {
    let audioPath: string | null = null;
    const startedAt = Date.now();

    try {
      const language = generation.languageCode.split('-')[0].toLowerCase();

      let audio: Buffer;

      if (generation.modelId === 'fish-s3-pro') {
        // Fish Audio keeps using its existing catalogue voice ID.
        audio = await this.fishAudioService.synthesize({
          text: generation.text,
          language,
          voiceId: generation.voiceId,
          format: generation.outputFormat as 'mp3' | 'wav' | 'pcm',
        });
      } else {
        // Resolve a Maya3 catalogue voice or an owned custom voice clone.
        let engineVoice: string;

        try {
          engineVoice = this.voicesService.getEngineVoice(
            generation.voiceId,
          );
        } catch (error) {
          if (!(error instanceof NotFoundException)) {
            throw error;
          }

          const customVoice = await this.voiceClonesService.resolveForTts(
            generation.userId,
            generation.voiceId,
          );

          engineVoice = customVoice.providerVoiceId;
        }

        audio = await this.maya3Service.synthesize({
          text: generation.text,
          language,
          voice: engineVoice,
        });
      }

      const extension =
        generation.outputFormat === 'pcm'
          ? 'pcm'
          : generation.outputFormat;

      audioPath = await this.audioStorage.save(
        generation.userId,
        generation.id,
        audio,
        extension,
      );

      const completed = await this.database.db.transaction(async (tx) => {
        const [row] = await tx
          .update(ttsGenerations)
          .set({
            status: 'completed',
            audioPath,
            durationSeconds:
              generation.outputFormat === 'wav'
                ? getWavDurationSeconds(audio)
                : null,
            fileSizeBytes: audio.length,
            creditsCharged: generation.text.length,
            completedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(ttsGenerations.id, generation.id),
              eq(ttsGenerations.status, 'processing'),
            ),
          )
          .returning();

        if (!row) {
          return null;
        }

        await tx.insert(usageLedger).values({
          userId: generation.userId,
          generationId: generation.id,
          type: 'tts_generation',
          status: 'settled',
          creditsDelta: -generation.text.length,
          characters: generation.text.length,
          description: `Generated "${generation.title ?? this.previewOf(generation.text)}" with ${generation.voiceName}`,
        });

        return row;
      });

      if (!completed) {
        await this.removeUnlessCompleted(generation.id, audioPath);
        return;
      }

      this.recordGeneration('completed', generation.modelId, startedAt);
      this.logger.log(`TTS generation completed: ${generation.id}`);
    } catch (error) {
      await this.tracer.captureError(
        error instanceof Error ? error : new Error(String(error)),
        { generationId: generation.id, modelId: generation.modelId },
      );

      this.recordGeneration('failed', generation.modelId, startedAt);

      this.logger.error(
        `TTS generation failed: ${generation.id}`,
        error instanceof Error ? error.stack : String(error),
      );

      if (audioPath) {
        try {
          await this.removeUnlessCompleted(generation.id, audioPath);
        } catch (cleanupError) {
          this.logger.warn(
            `Could not remove incomplete audio for ${generation.id}`,
            cleanupError instanceof Error
              ? cleanupError.message
              : String(cleanupError),
          );
        }
      }

      const known = error instanceof HttpException ? error : null;

      await this.database.db
        .update(ttsGenerations)
        .set({
          status: 'failed',
          errorCode: known ? 'ENGINE_ERROR' : 'GENERATION_FAILED',
          errorMessage:
            known?.message ??
            'Something went wrong while generating the audio',
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(ttsGenerations.id, generation.id),
            eq(ttsGenerations.status, 'processing'),
          ),
        );
    }
  }

  /** Called when BullMQ gives up on a job, so its credits are released. */
  async failInterrupted(generationId: string): Promise<void> {
    await this.database.db
      .update(ttsGenerations)
      .set({
        status: 'failed',
        errorCode: 'GENERATION_INTERRUPTED',
        errorMessage: 'Generation was interrupted. Please try again.',
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(ttsGenerations.id, generationId),
          inArray(ttsGenerations.status, ['queued', 'processing']),
        ),
      );
  }

  private async removeUnlessCompleted(id: string, audioPath: string) {
    const [row] = await this.database.db
      .select({ status: ttsGenerations.status })
      .from(ttsGenerations)
      .where(eq(ttsGenerations.id, id))
      .limit(1);

    if (row?.status !== 'completed') {
      await this.audioStorage.remove(audioPath);
    }
  }

  private recordGeneration(
    status: 'completed' | 'failed',
    model: string,
    startedAt: number,
  ) {
    this.tracer
      .counter('tts_generations_total', { labels: ['status', 'model'] })
      .increment({ status, model });

    this.tracer
      .summary('tts_generation_duration_ms', {
        labels: ['completed', 'failed'],
      })
      .observe(Date.now() - startedAt, status);
  }

  private async findOwned(userId: string, id: string) {
    const generation = await this.database.db.query.ttsGenerations.findFirst({
      where: and(
        eq(ttsGenerations.id, id),
        eq(ttsGenerations.userId, userId),
      ),
    });

    if (!generation) {
      throw new NotFoundException('Generation not found');
    }

    return generation;
  }

  private toResponse(row: TtsGeneration) {
    const completed = row.status === 'completed';

    return {
      id: row.id,
      title: row.title ?? undefined,
      text: row.text,
      voiceId: row.voiceId,
      voiceName: row.voiceName,
      modelId: row.modelId,
      modelName: row.modelName,
      languageCode: row.languageCode,
      outputFormat: row.outputFormat,
      status: row.status,
      progressPercent: completed ? 100 : undefined,
      estimatedDurationSeconds: row.durationSeconds ?? undefined,
      audio:
        completed && row.audioPath
          ? this.buildAudioAsset(row)
          : undefined,
      usage: completed
        ? {
            characters: row.text.length,
            creditsCharged: row.creditsCharged,
            settled: true,
          }
        : undefined,
      error:
        row.status === 'failed'
          ? {
              code: row.errorCode ?? 'GENERATION_FAILED',
              message: row.errorMessage ?? 'Generation failed',
            }
          : undefined,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      completedAt: row.completedAt?.toISOString(),
    };
  }

  private buildAudioAsset(row: TtsGeneration) {
    return {
      url: this.audioUrl(row.id),
      mimeType: this.mimeTypeFor(row.outputFormat),
      durationSeconds: row.durationSeconds ?? 0,
      fileSizeBytes: row.fileSizeBytes ?? undefined,
      filename: this.filenameFor(row),
    };
  }

  audioUrl(id: string): string {
    const base =
      this.configService.get<string>('API_PUBLIC_URL') ??
      `http://localhost:${this.configService.get('PORT') ?? 3000}`;

    return `${base.replace(/\/+$/, '')}/api/v1/tts/generations/${id}/file`;
  }

  private mimeTypeFor(format: string): string {
    if (format === 'mp3') return 'audio/mpeg';
    if (format === 'pcm') return 'audio/L16';
    if (format === 'ogg') return 'audio/ogg';
    return 'audio/wav';
  }

  private filenameFor(row: TtsGeneration): string {
    const extension = row.outputFormat === 'pcm' ? 'pcm' : row.outputFormat;
    return `speech-${row.id.slice(0, 8)}.${extension}`;
  }

  private previewOf(text: string): string {
    return text.length > 40 ? `${text.slice(0, 40)}…` : text;
  }
}
