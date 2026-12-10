import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SynthesizeParams {
  text: string;
  /** Two-letter language code Maya3 expects, e.g. "bn". */
  language: string;
  /** Maya3 voice name, e.g. "Ahana". */
  voice: string;
}

/**
 * Talks to the Maya3 inference server deployed with inference/maya3/modal_app.py.
 * Same request that inference/maya3/test_voice.py sends:
 *   POST {MAYA3_URL}/v1/audio/speech  with Modal proxy-auth headers.
 */
@Injectable()
export class Maya3Service {
  private readonly logger = new Logger(Maya3Service.name);

  constructor(private configService: ConfigService) {}

  async synthesize({ text, language, voice }: SynthesizeParams): Promise<Buffer> {
    const baseUrl = this.configService
      .get<string>('MAYA3_URL')
      ?.replace(/\/+$/, '');
    const tokenId = this.configService.get<string>('MODAL_PROXY_TOKEN_ID');
    const tokenSecret = this.configService.get<string>(
      'MODAL_PROXY_TOKEN_SECRET',
    );

    if (!baseUrl || !tokenId || !tokenSecret) {
      throw new ServiceUnavailableException(
        'The speech engine is not configured on the server',
      );
    }

    // The first request after idle can take minutes while Modal starts the
    // container and loads the model, so the default timeout is generous.
    const timeoutMs =
      Number(this.configService.get('MAYA3_TIMEOUT_MS')) || 10 * 60 * 1000;

    let response: Response;

    try {
      response = await fetch(`${baseUrl}/v1/audio/speech`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Modal-Key': tokenId,
          'Modal-Secret': tokenSecret,
        },
        body: JSON.stringify({
          model: 'maya3',
          input: text,
          language,
          voice,
          response_format: 'wav',
          normalize: true,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      this.logger.error('Could not reach the Maya3 server', error);
      throw new BadGatewayException('Could not reach the speech engine');
    }

    if (!response.ok) {
      this.logger.error(`Maya3 server answered HTTP ${response.status}`);
      throw new BadGatewayException(
        `The speech engine failed (HTTP ${response.status})`,
      );
    }

    const audio = Buffer.from(await response.arrayBuffer());

    const isWav =
      audio.length > 12 &&
      audio.toString('ascii', 0, 4) === 'RIFF' &&
      audio.toString('ascii', 8, 12) === 'WAVE';

    if (!isWav) {
      this.logger.error('Maya3 server returned something that is not WAV');
      throw new BadGatewayException('The speech engine returned invalid audio');
    }

    return audio;
  }
}
