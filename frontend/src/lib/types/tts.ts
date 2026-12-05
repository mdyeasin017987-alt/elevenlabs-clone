export type TtsModelStatus = 'available' | 'beta' | 'maintenance' | 'deprecated';
export type TtsOutputFormat = 'mp3' | 'wav' | 'ogg' | 'pcm';

export interface TtsModelCapabilities {
	readonly speed: boolean;
	readonly pitch: boolean;
	readonly stability: boolean;
	readonly similarity: boolean;
	readonly style: boolean;
	readonly speakerBoost: boolean;
	readonly supportsCancel: boolean;
}

export interface TtsModel {
	readonly id: string;
	readonly name: string;
	readonly shortCode: string;
	readonly description: string;
	readonly isNew: boolean;
	readonly status: TtsModelStatus;
	readonly tags: readonly string[];
	readonly supportedLanguages: readonly string[];
	readonly maxInputLength: number;
	readonly supportedOutputFormats: readonly TtsOutputFormat[];
	readonly defaultOutputFormat: TtsOutputFormat;
	readonly capabilities: TtsModelCapabilities;
	readonly supportsCustomVoices: boolean;
}

export type TtsGenerationStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface TtsGenerationSettings {
	readonly speed?: number;
	readonly pitch?: number;
	readonly stability?: number;
	readonly similarity?: number;
	readonly style?: number;
	readonly speakerBoost?: boolean;
}

export interface CreateTtsGenerationInput {
	readonly text: string;
	readonly voiceId: string;
	readonly modelId: string;
	readonly languageCode: string;
	readonly outputFormat: TtsOutputFormat;
	readonly settings?: TtsGenerationSettings;
	readonly projectId?: string;
	readonly title?: string;
	readonly idempotencyKey: string;
}

export interface TtsAudioAsset {
	readonly url: string;
	readonly mimeType: string;
	readonly durationSeconds: number;
	readonly fileSizeBytes?: number;
	readonly expiresAt?: string;
	readonly filename?: string;
}

export interface TtsGeneration {
	readonly id: string;
	readonly title?: string;
	readonly text: string;
	readonly voiceId: string;
	readonly voiceName: string;
	readonly modelId: string;
	readonly modelName: string;
	readonly languageCode: string;
	readonly outputFormat: TtsOutputFormat;
	readonly status: TtsGenerationStatus;
	readonly progressPercent?: number;
	readonly estimatedDurationSeconds?: number;
	readonly audio?: TtsAudioAsset;
	readonly usage?: {
		readonly characters: number;
		readonly creditsCharged: number;
		readonly settled: boolean;
	};
	readonly error?: {
		readonly code: string;
		readonly message: string;
	};
	readonly projectId?: string;
	readonly createdAt: string;
	readonly updatedAt: string;
	readonly completedAt?: string;
}
