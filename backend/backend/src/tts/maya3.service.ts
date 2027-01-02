
import {
  BadGatewayException,
  GatewayTimeoutException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

export interface SynthesizeParams {
  text: string;
  language: string;
  voice: string;
}

@Injectable()
export class Maya3Service {
  private readonly logger = new Logger(Maya3Service.name);

  private readonly maxAudioBytes = 50 * 1024 * 1024;

  constructor(
    private readonly configService: ConfigService,
  ) {}

  async synthesize({
    text,
    language,
    voice,
  }: SynthesizeParams): Promise<Buffer> {
    const root = this.configService
      .get<string>('MAYA3_BASE_URL')
      ?.replace(/\/+$/, '');
    const baseUrl = root
      ? `${root}/generate`
      : this.configService.get<string>('MAYA3_URL')?.replace(/\/+$/, '');

    const apiToken = this.configService.get<string>(
      'MAYA3_API_TOKEN',
    );

    if (!baseUrl || !apiToken) {
      throw new ServiceUnavailableException(
        'Maya3 configuration is missing',
      );
    }

    const timeoutMs =
      Number(this.configService.get('MAYA3_TIMEOUT_MS')) ||
      10 * 60 * 1000;

    let response: Response;

    // 1. Request Maya3
    try {
      response = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify({
          text,
          lang: language,
          voice,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      this.logger.error(
        'Maya3 connection failed',
        error instanceof Error ? error.stack : undefined,
      );

      if (
        error instanceof Error &&
        (error.name === 'TimeoutError' ||
          error.name === 'AbortError')
      ) {
        throw new GatewayTimeoutException(
          'Maya3 generation timed out',
        );
      }

      throw new BadGatewayException(
        'Unable to connect to Maya3',
      );
    }

        // 2. Check HTTP response
    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      this.logger.error(
        `Maya3 returned HTTP ${response.status} for URL: ${baseUrl} | Body: ${errorBody}`,
      );

      throw new BadGatewayException(
        `Maya3 generation failed (${response.status})`,
      );
    }

    // 3. Validate content type
    const contentType = response.headers
      .get('content-type')
      ?.split(';')[0]
      .trim()
      .toLowerCase();

    if (
      contentType &&
      contentType !== 'audio/wav' &&
      contentType !== 'audio/x-wav' &&
      contentType !== 'application/octet-stream'
    ) {
      throw new BadGatewayException(
        `Maya3 returned unsupported content type: ${contentType}`,
      );
    }

    // 4. Check content length
    const contentLength = Number(
      response.headers.get('content-length'),
    );

    if (
      Number.isFinite(contentLength) &&
      contentLength > this.maxAudioBytes
    ) {
      throw new BadGatewayException(
        'Maya3 audio exceeds maximum allowed size',
      );
    }

    // 5. Download audio
    let audio: Buffer;

    try {
      audio = Buffer.from(await response.arrayBuffer());
    } catch (error) {
      this.logger.error(
        'Failed to download Maya3 audio',
        error instanceof Error ? error.stack : undefined,
      );

      if (
        error instanceof Error &&
        (error.name === 'TimeoutError' ||
          error.name === 'AbortError')
      ) {
        throw new GatewayTimeoutException(
          'Maya3 generation timed out',
        );
      }

      throw new BadGatewayException(
        'Failed to download Maya3 audio',
      );
    }

    // 6. Validate audio size
    if (audio.length > this.maxAudioBytes) {
      throw new BadGatewayException(
        'Maya3 audio exceeds maximum allowed size',
      );
    }

    // 7. Validate empty audio
    if (audio.length === 0) {
      throw new BadGatewayException(
        'Maya3 returned empty audio',
      );
    }

    // 8. Validate WAV header
    const isWav =
      audio.length > 44 &&
      audio.toString('ascii', 0, 4) === 'RIFF' &&
      audio.toString('ascii', 8, 12) === 'WAVE';

    if (!isWav) {
      throw new BadGatewayException(
        'Maya3 returned invalid WAV audio',
      );
    }

    this.logger.log(
      `Maya3 audio generated successfully (${audio.length} bytes)`,
    );

    return audio;
  }
}
