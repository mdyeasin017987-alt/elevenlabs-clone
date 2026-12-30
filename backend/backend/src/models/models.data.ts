/**
 * TTS model catalogue (read-only reference data, same idea as voices.data.ts).
 *
 * The original frontend listed four made-up "vocalis-*" models. The only
 * engine that really exists in this project is Maya3 (see inference/maya3),
 * and it returned WAV audio in the provided test script, so that is the only
 * model and output format we advertise.
 *
 * ASSUMPTIONS to verify against your Maya3 deployment:
 *  - supportedLanguages (only Bangla "bn" is proven by test_voice.py)
 *  - maxInputLength (a safe limit chosen here, not taken from Maya3)
 */
export type TtsOutputFormat = 'mp3' | 'wav' | 'ogg' | 'pcm';

export interface TtsModelEntry {
  id: string;
  name: string;
  shortCode: string;
  description: string;
  isNew: boolean;
  status: 'available' | 'beta' | 'maintenance' | 'deprecated';
  tags: string[];
  supportedLanguages: string[];
  maxInputLength: number;
  supportedOutputFormats: TtsOutputFormat[];
  defaultOutputFormat: TtsOutputFormat;
  capabilities: {
    speed: boolean;
    pitch: boolean;
    stability: boolean;
    similarity: boolean;
    style: boolean;
    speakerBoost: boolean;
    supportsCancel: boolean;
  };
  supportsCustomVoices: boolean;
}

export const MAYA3_MODEL_ID = 'maya3';

export const TTS_MODELS: TtsModelEntry[] = [
  {
    id: MAYA3_MODEL_ID,
    name: 'Maya3',
    shortCode: 'M3',
    description:
      'Natural Bangla and English text-to-speech running on a Modal-hosted Maya3 inference server.',
    isNew: true,
    status: 'available',
    tags: ['Bangla', 'English', 'Natural'],
    supportedLanguages: ['bn-BD', 'en-US', 'en-GB'],
    maxInputLength: 2000,
    supportedOutputFormats: ['wav'],
    defaultOutputFormat: 'wav',
    capabilities: {
      speed: false,
      pitch: false,
      stability: false,
      similarity: false,
      style: false,
      speakerBoost: false,
      supportsCancel: true,
    },
    supportsCustomVoices: false,
  },
  {
    id: 'fish-s3-pro',
    name: 'Fish Audio S3 Pro',
    shortCode: 'FISH',
    description: 'Fish Audio S3 Pro hosted API. Requires a server-side API key and a configured reference voice.',
    isNew: true,
    status: 'beta',
    tags: ['Multilingual', 'Voice cloning'],
    supportedLanguages: ['bn-BD', 'en-US', 'en-GB'],
    maxInputLength: 5000,
    supportedOutputFormats: ['mp3', 'wav', 'pcm'],
    defaultOutputFormat: 'mp3',
    capabilities: {
      speed: false,
      pitch: false,
      stability: false,
      similarity: false,
      style: false,
      speakerBoost: false,
      supportsCancel: false,
    },
    supportsCustomVoices: true,
  },
];
