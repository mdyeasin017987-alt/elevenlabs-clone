import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createReadStream } from 'fs';
import { mkdir, rm, stat, writeFile } from 'fs/promises';
import { dirname, join, resolve, sep } from 'path';
import type { Readable } from 'stream';

const CONTENT_TYPES: Record<string, string> = {
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  pcm: 'audio/L16',
};

/**
 * Stores generated audio in Cloudflare R2 when the R2_* variables are set,
 * otherwise on the local disk (AUDIO_STORAGE_DIR, default ./storage/audio).
 *
 * The key/path is <userId>/<generationId>.<format> in both cases, and the
 * database keeps only that relative path. The bucket stays private: files are
 * streamed through the API, so ownership checks still apply.
 */
@Injectable()
export class AudioStorageService {
  private readonly logger = new Logger(AudioStorageService.name);
  private readonly rootDir: string;
  private readonly r2: S3Client | null = null;
  private readonly bucket: string = '';

  constructor(configService: ConfigService) {
    this.rootDir = resolve(
      configService.get<string>('AUDIO_STORAGE_DIR') ??
        join(process.cwd(), 'storage', 'audio'),
    );

    const accountId = configService.get<string>('R2_ACCOUNT_ID')?.trim();
    const accessKeyId = configService.get<string>('R2_ACCESS_KEY_ID')?.trim();
    const secretAccessKey = configService
      .get<string>('R2_SECRET_ACCESS_KEY')
      ?.trim();
    const bucket = configService.get<string>('R2_BUCKET')?.trim();

    const values = [accountId, accessKeyId, secretAccessKey, bucket];

    if (values.every((value) => !value)) {
      this.logger.warn('R2 is not configured, storing audio on local disk');
      return;
    }

    if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
      throw new Error(
        'Incomplete R2 config: set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET',
      );
    }

    this.bucket = bucket;
    this.r2 = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  /** Saves the audio and returns the relative path to store in the DB. */
  async save(
    userId: string,
    generationId: string,
    audio: Buffer,
    extension = 'wav',
  ): Promise<string> {
    const relativePath = `${userId}/${generationId}.${extension}`;
    const fullPath = this.resolveSafe(relativePath);

    if (this.r2) {
      await this.r2.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: relativePath,
          Body: audio,
          ContentType: CONTENT_TYPES[extension] ?? 'application/octet-stream',
        }),
      );
    } else {
      await mkdir(dirname(fullPath), { recursive: true });
      await writeFile(fullPath, audio);
    }

    return relativePath;
  }

  async openStream(
    relativePath: string,
  ): Promise<{ stream: Readable; size: number }> {
    const fullPath = this.resolveSafe(relativePath);

    if (this.r2) {
      const object = await this.r2.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: relativePath }),
      );

      return {
        stream: object.Body as Readable,
        size: object.ContentLength ?? 0,
      };
    }

    const info = await stat(fullPath);

    return { stream: createReadStream(fullPath), size: info.size };
  }

  async remove(relativePath: string | null | undefined) {
    if (!relativePath) return;

    const fullPath = this.resolveSafe(relativePath);

    if (this.r2) {
      await this.r2.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: relativePath }),
      );
      return;
    }

    await rm(fullPath, { force: true });
  }

  /** Deletes all audio of one user. */
  async removeUser(userId: string) {
    const fullPath = this.resolveSafe(userId);

    if (!this.r2) {
      await rm(fullPath, { recursive: true, force: true });
      return;
    }

    let continuationToken: string | undefined;

    do {
      // One page holds at most 1000 keys, which is also the delete limit.
      const page = await this.r2.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: `${userId}/`,
          ContinuationToken: continuationToken,
        }),
      );

      const keys = (page.Contents ?? []).flatMap((item) =>
        item.Key ? [{ Key: item.Key }] : [],
      );

      if (keys.length > 0) {
        const result = await this.r2.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: { Objects: keys, Quiet: true },
          }),
        );

        if (result.Errors?.length) {
          throw new Error(
            `Could not delete ${result.Errors.length} audio file(s) from R2`,
          );
        }
      }

      continuationToken = page.NextContinuationToken;
    } while (continuationToken);
  }

  /** Refuses any path that would escape the storage folder. */
  private resolveSafe(relativePath: string): string {
    const fullPath = resolve(this.rootDir, relativePath);

    if (!fullPath.startsWith(this.rootDir + sep)) {
      throw new Error('Invalid audio path');
    }

    return fullPath;
  }
}
