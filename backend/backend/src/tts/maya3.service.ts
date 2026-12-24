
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

  constructor(
    private readonly configService: ConfigService,
  ) {}

  async synthesize({
    text,
    language,
    voice,
  }: SynthesizeParams): Promise<Buffer> {

    const baseUrl = this.configService
      .get<string>('MAYA3_URL')
      ?.replace(/\/+$/, '');

    const apiToken = this.configService.get<string>(
      'MAYA3_API_TOKEN',
    );

    if (!baseUrl || !apiToken) {
      throw new ServiceUnavailableException(
        'Maya3 configuration is missing',
      );
    }

    const timeoutMs =
      Number(
        this.configService.get('MAYA3_TIMEOUT_MS'),
      ) || 10 * 60 * 1000;

    let response: Response;

    try {
      response = await fetch(`${baseUrl}/generate`, {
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

      if (
        error instanceof Error &&
        error.name === 'TimeoutError'
      ) {
        this.logger.warn('Maya3 request timed out');

        throw new GatewayTimeoutException(
          'Maya3 generation timed out',
        );
      }

      this.logger.error(
        'Could not connect to Maya3',
      );

      throw new BadGatewayException(
        'Could not reach Maya3 inference server',
      );
    }

    if (!response.ok) {
      this.logger.error(
        `Maya3 HTTP error: ${response.status}`,
      );

      throw new BadGatewayException(
        `Maya3 generation failed (${response.status})`,
      );
    }

    const contentLength = Number(
      response.headers.get('content-length'),
    );

    const maxAudioBytes =
      50 * 1024 * 1024;

    if (
      Number.isFinite(contentLength) &&
      contentLength > maxAudioBytes
    ) {
      throw new BadGatewayException(
        'Audio exceeds maximum size',
      );
    }

    const audio = Buffer.from(
      await response.arrayBuffer(),
    );

    if (audio.length > maxAudioBytes) {
      throw new BadGatewayException(
        'Audio exceeds maximum size',
      );
    }

    const isWav =
      audio.length > 44 &&
      audio.toString('ascii', 0, 4) === 'RIFF' &&
      audio.toString('ascii', 8, 12) === 'WAVE';

    if (!isWav) {
      this.logger.error('Invalid WAV response from Maya3');

      throw new BadGatewayException(
        'Maya3 returned invalid audio',
      );
    }

    return audio;
  }
}
