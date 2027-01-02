
import {
  BadGatewayException,
  GatewayTimeoutException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

export type Maya3CloneMode = 'icl_spk' | 'icl' | 'spk';

export interface RegisterMaya3VoiceParams {
  voiceId: string;
  audio: Buffer;
  transcript: string;
  language: string;
  mode?: Maya3CloneMode;
}

export interface Maya3VoiceInfo {
  id: string;
  mode: string;
  ref_lang?: string | null;
  meta?: Record<string, unknown>;
}

@Injectable()
export class Maya3VoiceService {
  private readonly logger = new Logger(Maya3VoiceService.name);

  constructor(
    private readonly config: ConfigService,
  ) {}

  private getConfig() {
    const baseUrl = this.config
      .get<string>('MAYA3_BASE_URL')
      ?.replace(/\/+$/, '');

    const token = this.config.get<string>('MAYA3_API_TOKEN');

    if (!baseUrl || !token) {
      throw new ServiceUnavailableException(
        'Maya3 voice API configuration is missing',
      );
    }

    return { baseUrl, token };
  }

  private async request<T>(
    path: string,
    method: 'GET' | 'POST',
    body?: unknown,
  ): Promise<T> {
    const { baseUrl, token } = this.getConfig();

    const timeoutMs =
      Number(this.config.get('MAYA3_TIMEOUT_MS')) || 600_000;

    let response: Response;

    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body !== undefined
            ? { 'Content-Type': 'application/json' }
            : {}),
        },
        ...(body !== undefined
          ? { body: JSON.stringify(body) }
          : {}),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === 'TimeoutError' ||
          error.name === 'AbortError')
      ) {
        throw new GatewayTimeoutException(
          'Maya3 voice operation timed out',
        );
      }

      this.logger.error(
        'Maya3 voice API connection failed',
        error instanceof Error ? error.stack : undefined,
      );

      throw new BadGatewayException(
        'Unable to connect to Maya3 voice API',
      );
    }

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');

      this.logger.error(
        `Maya3 voice API error: HTTP ${response.status}: ${errorBody.slice(0, 500)}`,
      );

      if (response.status === 404) {
        throw new NotFoundException(
          'Maya3 voice was not found',
        );
      }

      if (response.status === 409) {
        throw new BadGatewayException(
          'Maya3 voice already exists',
        );
      }

      throw new BadGatewayException(
        `Maya3 voice operation failed (${response.status})`,
      );
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new BadGatewayException(
        'Maya3 returned an invalid response',
      );
    }
  }

  async listVoices(): Promise<string[]> {
    const result = await this.request<{ voices: string[] }>('/voices', 'GET');
    return result.voices ?? [];
  }

  async registerVoice(
    params: RegisterMaya3VoiceParams,
  ): Promise<Maya3VoiceInfo> {
    if (params.audio.length === 0) {
      throw new BadGatewayException(
        'Reference audio is empty',
      );
    }

    if (params.audio.length > 20 * 1024 * 1024) {
      throw new BadGatewayException(
        'Reference audio exceeds the maximum size',
      );
    }

    return this.request<Maya3VoiceInfo>(
      '/voices/register',
      'POST',
      {
        voice_id: params.voiceId,
        ref_audio_b64: params.audio.toString('base64'),
        ref_text: params.transcript,
        lang: params.language,
        mode: params.mode ?? 'icl_spk',
        replace: false,
      },
    );
  }

  /** Deleting a voice the engine no longer has counts as success. */
  async deleteVoice(voiceId: string): Promise<void> {
    try {
      await this.request('/voices/delete', 'POST', { voice_id: voiceId });
    } catch (error) {
      if (error instanceof NotFoundException) return;
      throw error;
    }
  }
}
