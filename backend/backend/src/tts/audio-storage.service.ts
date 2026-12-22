import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createReadStream } from 'fs';
import { mkdir, rm, stat, writeFile } from 'fs/promises';
import { dirname, join, resolve, sep } from 'path';

/**
 * Stores generated audio on the local disk (AUDIO_STORAGE_DIR, default
 * ./storage/audio). Files are saved as <userId>/<generationId>.<format> and the
 * database keeps only that relative path.
 *
 * Local disk is fine for development. On hosts with an ephemeral disk
 * (Render, Railway, Vercel...) swap this class for S3/R2 later: the rest of
 * the code only uses save / openStream / remove.
 */
@Injectable()
export class AudioStorageService {
  private readonly rootDir: string;

  constructor(configService: ConfigService) {
    this.rootDir = resolve(
      configService.get<string>('AUDIO_STORAGE_DIR') ??
        join(process.cwd(), 'storage', 'audio'),
    );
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

    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, audio);

    return relativePath;
  }

  async openStream(relativePath: string) {
    const fullPath = this.resolveSafe(relativePath);
    const info = await stat(fullPath);

    return { stream: createReadStream(fullPath), size: info.size };
  }

  async remove(relativePath: string | null | undefined) {
    if (!relativePath) return;

    await rm(this.resolveSafe(relativePath), { force: true });
  }

  /** Deletes all audio of one user. */
  async removeUser(userId: string) {
    await rm(this.resolveSafe(userId), { recursive: true, force: true });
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
