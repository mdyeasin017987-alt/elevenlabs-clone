import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, eq, inArray, lt, sql } from 'drizzle-orm';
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

@Injectable()
export class TtsService {
  private readonly logger = new Logger(TtsService.name);

  constructor(
    private readonly database: DatabaseService,
    private configService: ConfigService,
    private modelsService: ModelsService,
    private voicesService: VoicesService,
    private usageService: UsageService,
    private maya3Service: Maya3Service,
    private fishAudioService: FishAudioService,
    private audioStorage: AudioStorageService,
  ) {}

  async create(user: User, dto: CreateTtsGenerationDto) {
    // Same key sent twice (double click, retry) -> return the first result.
    if (dto.idempotencyKey) {
      const existing = await this.database.db.query.ttsGenerations.findFirst({
        where: and(
          eq(ttsGenerations.userId, user.id),
          eq(ttsGenerations.idempotencyKey, dto.idempotencyKey),
        ),
      });

      if (existing) return this.toResponse(existing);
    }

    const model = this.modelsService.findOne(dto.modelId);
    const voice = this.voicesService.findEntry(dto.voiceId);
    const text = dto.text.trim();

    if (model.status !== 'available' && model.status !== 'beta') {
      throw new BadRequestException(`${model.name} is not available right now`);
    }

    if (!voice.supportedModelIds.includes(model.id)) {
      throw new BadRequestException(
        `${voice.name} cannot be used with ${model.name}`,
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

    // Serialize each user's reservation check + pending-row insert. This prevents
    // two concurrent requests from both spending the same remaining credits.
    const reservation = await this.database.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`);

      // Recheck the idempotency key while holding the per-user lock. The
      // earlier lookup is only a fast path; concurrent retries can pass it.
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
        if (existing) return { generation: existing, created: false };
      }

      // server বন্ধ হয়ে আটকে থাকা পুরনো row গুলোর credit ছেড়ে দাও
      await tx
        .update(ttsGenerations)
        .set({
          status: 'failed',
          errorCode: 'GENERATION_FAILED',
          errorMessage: 'Generation was interrupted',
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(ttsGenerations.userId, user.id),
            inArray(ttsGenerations.status, ['queued', 'processing']),
            lt(ttsGenerations.updatedAt, new Date(Date.now() - 30 * 60_000)),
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
          voiceId: voice.id,
          voiceName: voice.name,
          modelId: model.id,
          modelName: model.name,
          languageCode: dto.languageCode,
          outputFormat: dto.outputFormat,
          status: 'processing',
          settings: dto.settings ?? null,
          idempotencyKey: dto.idempotencyKey ?? null,
        })
        .returning();
      return { generation: created, created: true };
    });

    if (!reservation.created) return this.toResponse(reservation.generation);

    const finished = await this.runGeneration(reservation.generation, voice.id);

    return this.toResponse(finished);
  }

  async findOne(userId: string, id: string) {
    return this.toResponse(await this.findOwned(userId, id));
  }

  async getAudio(userId: string, id: string) {
    const generation = await this.findOwned(userId, id);

    if (generation.status !== 'completed' || !generation.audioPath) {
      throw new NotFoundException('Audio is not available for this generation');
    }

    return this.buildAudioAsset(generation);
  }

  /** Streams the generated audio file (the URL given in `audio.url`). */
  async openAudioFile(userId: string, id: string) {
    const generation = await this.findOwned(userId, id);

    if (generation.status !== 'completed' || !generation.audioPath) {
      throw new NotFoundException('Audio is not available for this generation');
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

    // Only a generation that is still waiting/running can be cancelled.
    const [cancelled] = await this.database.db
      .update(ttsGenerations)
      .set({ status: 'cancelled', updatedAt: new Date() })
      .where(
        and(
          eq(ttsGenerations.id, id),
          eq(ttsGenerations.userId, userId),
          inArray(ttsGenerations.status, ['queued', 'processing']),
        ),
      )
      .returning();

    return this.toResponse(cancelled ?? (await this.findOwned(userId, id)));
  }

  // -------------------------------------------------------------------------

  /** Calls the selected provider, stores the audio, charges credits. Never throws: failures
   *  are saved on the row so the user can see them in their history. */
  private async runGeneration(generation: TtsGeneration, voiceId: string) {
    try {
      const language = generation.languageCode.split('-')[0].toLowerCase();
      const audio =
        generation.modelId === 'fish-s3-pro'
          ? await this.fishAudioService.synthesize({
              text: generation.text,
              language,
              voiceId,
              format: generation.outputFormat as 'mp3' | 'wav' | 'pcm',
            })
          : await this.maya3Service.synthesize({
              text: generation.text,
              language,
              voice: this.voicesService.getEngineVoice(voiceId),
            });

      const extension = generation.outputFormat === 'pcm' ? 'pcm' : generation.outputFormat;
      const audioPath = await this.audioStorage.save(
        generation.userId,
        generation.id,
        audio,
        extension,
      );

      const done = await this.database.db.transaction(async (tx) => {
        const [completed] = await tx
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

        if (!completed) return null;

        // Completion and charge commit together: no uncharged completed audio
        // and no charge for a cancelled/failed generation.
        await tx.insert(usageLedger).values({
          userId: generation.userId,
          generationId: generation.id,
          type: 'tts_generation',
          status: 'settled',
          creditsDelta: -generation.text.length,
          characters: generation.text.length,
          description: `Generated "${generation.title ?? this.previewOf(generation.text)}" with ${generation.voiceName}`,
        });
        return completed;
      });

      if (!done) {
        // The user cancelled while the engine was working: drop the audio, charge nothing.
        await this.audioStorage.remove(audioPath);
        return this.findOwned(generation.userId, generation.id);
      }

      return done;
    } catch (error) {
      this.logger.error(`Generation ${generation.id} failed`, error);

      // HttpExceptions come from Maya3Service and carry a safe, readable message.
      const known = error instanceof HttpException ? error : null;

      const [failed] =       await this.database.db
        .update(ttsGenerations)
        .set({
          status: 'failed',
          errorCode: known ? 'ENGINE_ERROR' : 'GENERATION_FAILED',
          errorMessage:
            known?.message ?? 'Something went wrong while generating the audio',
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(ttsGenerations.id, generation.id),
            eq(ttsGenerations.status, 'processing'),
          ),
        )
        .returning();

      return failed ?? (await this.findOwned(generation.userId, generation.id));
    }
  }

  private async findOwned(userId: string, id: string) {
    const generation = await this.database.db.query.ttsGenerations.findFirst({
      where: and(eq(ttsGenerations.id, id), eq(ttsGenerations.userId, userId)),
    });

    // Same answer for "does not exist" and "belongs to someone else".
    if (!generation) throw new NotFoundException('Generation not found');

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
      audio: completed && row.audioPath ? this.buildAudioAsset(row) : undefined,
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

  /** Public address of the (authenticated) file endpoint. */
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
    return `speech-${row.id.slice(0, 8)}.${row.outputFormat === 'pcm' ? 'pcm' : row.outputFormat}`;
  }

  private previewOf(text: string): string {
    return text.length > 40 ? `${text.slice(0, 40)}…` : text;
  }
}
