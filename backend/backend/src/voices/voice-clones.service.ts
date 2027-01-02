
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';

import { DatabaseService } from '../database/database.service.js';
import { voiceClones } from '../db/schema.js';
import { AudioStorageService } from '../tts/audio-storage.service.js';
import { getWavDurationSeconds } from '../tts/wav.util.js';
import { Maya3VoiceService } from './maya3-voice.service.js';

interface CreateVoiceCloneInput {
  name: string;
  languageCode: string;
  transcript: string;
  consentConfirmed: boolean;
  audio: Buffer;
}

@Injectable()
export class VoiceClonesService {
  private readonly logger = new Logger(VoiceClonesService.name);

  constructor(
    private readonly database: DatabaseService,
    private readonly audioStorage: AudioStorageService,
    private readonly maya3: Maya3VoiceService,
  ) {}

  async create(userId: string, input: CreateVoiceCloneInput) {
    const name = input.name.trim();
    const transcript = input.transcript.trim();
    const languageCode = input.languageCode.trim();

    if (!name || name.length > 100) {
      throw new BadRequestException('Name must be 1–100 characters');
    }

    if (!transcript || transcript.length > 5000) {
      throw new BadRequestException('Invalid reference transcript');
    }

    if (!/^(as|bn|en|gu|hi|kn|ml|mr|or|pa|ta|te)(-[A-Z]{2})?$/.test(languageCode)) {
      throw new BadRequestException('Unsupported language code');
    }

    if (input.consentConfirmed !== true) {
      throw new BadRequestException(
        'Voice owner consent is required',
      );
    }

    if (
      !Buffer.isBuffer(input.audio) ||
      input.audio.length === 0 ||
      input.audio.length > 20 * 1024 * 1024
    ) {
      throw new BadRequestException(
        'Invalid audio file or file too large',
      );
    }

    const duration = getWavDurationSeconds(input.audio);

    if (
      duration === null ||
      !Number.isFinite(duration) ||
      duration < 3 ||
      duration > 10
    ) {
      throw new BadRequestException(
        'Upload a valid WAV recording between 3 and 10 seconds',
      );
    }

    const id = randomUUID();
    const providerVoiceId = `tb_${id.replaceAll('-', '')}`;

    let audioPath: string | undefined;
    let recordCreated = false;
    let providerRegistered = false;

    try {
      audioPath = await this.audioStorage.save(
        userId,
        `voice-${id}`,
        input.audio,
        'wav',
      );

      await this.database.db.insert(voiceClones).values({
        id,
        userId,
        providerVoiceId,
        name,
        languageCode,
        referenceAudioPath: audioPath,
        referenceText: transcript,
        mode: 'icl_spk',
        referenceDurationSeconds: duration,
        consentConfirmedAt: new Date(),
        status: 'registering',
      });

      recordCreated = true;

      await this.maya3.registerVoice({
        voiceId: providerVoiceId,
        audio: input.audio,
        transcript,
        language: languageCode.split('-')[0].toLowerCase(),
        mode: 'icl_spk',
      });

      providerRegistered = true;

      const [updated] = await this.database.db
        .update(voiceClones)
        .set({
          status: 'ready',
          updatedAt: new Date(),
          failureReason: null,
        })
        .where(
          and(
            eq(voiceClones.id, id),
            eq(voiceClones.userId, userId),
            eq(voiceClones.status, 'registering'),
          ),
        )
        .returning();

      if (!updated) {
        throw new Error(
          'Voice registration succeeded but database update failed',
        );
      }

      return this.toPublic(updated);
    } catch (error) {
      // Compensate if the remote voice was registered but local
      // registration could not be completed.
      if (providerRegistered) {
        try {
          await this.maya3.deleteVoice(providerVoiceId);
        } catch (cleanupError) {
          this.logger.error(
            `Could not remove orphaned Maya3 voice ${providerVoiceId}`,
            cleanupError instanceof Error
              ? cleanupError.stack
              : String(cleanupError),
          );
        }
      }

      if (recordCreated) {
        await this.database.db
          .update(voiceClones)
          .set({
            status: 'failed',
            failureReason: 'Voice registration failed',
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(voiceClones.id, id),
              eq(voiceClones.userId, userId),
            ),
          )
          .catch((dbError: unknown) => {
            this.logger.error(
              'Could not update failed voice registration',
              dbError instanceof Error
                ? dbError.stack
                : String(dbError),
            );
          });
      } else if (audioPath) {
        // No database record exists, so this audio would otherwise
        // become an orphaned storage object.
        await this.audioStorage.remove(audioPath).catch(
          (cleanupError: unknown) => {
            this.logger.error(
              'Could not remove orphaned reference audio',
              cleanupError instanceof Error
                ? cleanupError.stack
                : String(cleanupError),
            );
          },
        );
      }

      this.logger.error(
        'Voice clone registration failed',
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /**
   * Resolves a custom voice for TTS.
   * Ownership and readiness are checked before returning provider ID.
   */
  async resolveForTts(userId: string, id: string) {
    const row = await this.findOne(userId, id);

    if (row.status !== 'ready') {
      throw new BadRequestException(
        'This voice clone is not ready for generation',
      );
    }

    return {
      id: row.id,
      name: row.name,
      providerVoiceId: row.providerVoiceId,
      supportedModelIds: ['maya3'],
    };
  }

  async getOne(userId: string, id: string) {
    return this.toPublic(await this.findOne(userId, id));
  }

  async findAll(userId: string) {
    const rows = await this.database.db
      .select()
      .from(voiceClones)
      .where(eq(voiceClones.userId, userId))
      .orderBy(desc(voiceClones.createdAt));

    return rows.map((row) => this.toPublic(row));
  }

  async findOne(userId: string, id: string) {
    // A non-UUID id would make Postgres throw a 500.
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
      throw new NotFoundException('Voice clone not found');
    }

    const [row] = await this.database.db
      .select()
      .from(voiceClones)
      .where(
        and(
          eq(voiceClones.id, id),
          eq(voiceClones.userId, userId),
        ),
      )
      .limit(1);

    if (!row) {
      throw new NotFoundException('Voice clone not found');
    }

    return row;
  }

  async rename(userId: string, id: string, name: string) {
    const cleanName = name.trim();

    if (!cleanName || cleanName.length > 100) {
      throw new BadRequestException(
        'Name must be 1–100 characters',
      );
    }

    const [updated] = await this.database.db
      .update(voiceClones)
      .set({
        name: cleanName,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(voiceClones.id, id),
          eq(voiceClones.userId, userId),
          eq(voiceClones.status, 'ready'),
        ),
      )
      .returning();

    if (!updated) {
      throw new NotFoundException('Ready voice clone not found');
    }

    return this.toPublic(updated);
  }

  async remove(userId: string, id: string) {
    const voice = await this.findOne(userId, id);

    // A registration stuck for 15+ minutes (server restart) may be deleted.
    if (
      voice.status === 'registering' &&
      Date.now() - voice.updatedAt.getTime() < 15 * 60_000
    ) {
      throw new BadRequestException('Voice clone is currently being processed');
    }

    const owned = and(eq(voiceClones.id, id), eq(voiceClones.userId, userId));

    // 'deleting' stays set if a step below fails, so the user can retry.
    if (voice.status !== 'failed') {
      await this.database.db
        .update(voiceClones)
        .set({ status: 'deleting', updatedAt: new Date() })
        .where(owned);

      await this.maya3.deleteVoice(voice.providerVoiceId);
    }

    await this.audioStorage.remove(voice.referenceAudioPath);

    await this.database.db
      .delete(voiceClones)
      .where(
        and(
          eq(voiceClones.id, id),
          eq(voiceClones.userId, userId),
        ),
      );

    return {
      message: 'Voice clone deleted',
    };
  }

  private toPublic(row: typeof voiceClones.$inferSelect) {
    return {
      id: row.id,
      name: row.name,
      languageCode: row.languageCode,
      durationSeconds: row.referenceDurationSeconds ?? undefined,
      status: row.status,
      createdAt: row.createdAt,
    };
  }
}
