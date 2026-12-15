import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type FishAudioFormat = 'mp3' | 'wav' | 'pcm';

@Injectable()
export class FishAudioService {
  private readonly logger = new Logger(FishAudioService.name);

  constructor(private readonly config: ConfigService) {}

  async synthesize(input: {
    text: string;
    voiceId: string;
    format: FishAudioFormat;
    language: string;
  }): Promise<Buffer> {
    const apiKey = this.config.get<string>('FISH_API_KEY');
    if (!apiKey) {
      throw new ServiceUnavailableException('Fish Audio is not configured on the server.');
    }

    const model = this.config.get<string>('FISH_AUDIO_MODEL') ?? 's3-pro';
    const voiceMap = this.readVoiceMap();
    const referenceId =
      voiceMap[input.voiceId] ??
      this.config.get<string>('FISH_DEFAULT_REFERENCE_ID');

    if (!referenceId) {
      throw new ServiceUnavailableException(
        `No Fish Audio reference voice is configured for voice "${input.voiceId}".`,
      );
    }

    let response: Response;
    try {
      response = await fetch('https://api.fish.audio/v1/tts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          model,
        },
        body: JSON.stringify({
          text: input.text,
          reference_id: referenceId,
          format: input.format,
          language: input.language,
        }),
        signal: AbortSignal.timeout(
          Number(this.config.get('FISH_AUDIO_TIMEOUT_MS')) || 180_000,
        ),
      });
    } catch (error) {
      this.logger.error('Could not reach Fish Audio', error);
      throw new BadGatewayException('Could not reach Fish Audio.');
    }

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 500);
      this.logger.error(`Fish Audio returned HTTP ${response.status}: ${detail}`);
      throw new BadGatewayException(
        `Fish Audio request failed (HTTP ${response.status}).`,
      );
    }

    const audio = Buffer.from(await response.arrayBuffer());
    if (audio.length < 16) {
      throw new BadGatewayException('Fish Audio returned an empty or invalid audio file.');
    }
    return audio;
  }

  private readVoiceMap(): Record<string, string> {
    const raw = this.config.get<string>('FISH_VOICE_MAP_JSON');
    if (!raw) return {};
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      return Object.fromEntries(
        Object.entries(parsed).filter(
          ([key, value]) => key.length > 0 && typeof value === 'string' && value.length > 0,
        ),
      );
    } catch {
      this.logger.error('FISH_VOICE_MAP_JSON is not valid JSON.');
      return {};
    }
  }
}
