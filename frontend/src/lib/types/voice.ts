import type { PaginationQuery } from './api';

export interface Voice {
	readonly id: string;
	readonly name: string;
	readonly description: string;
	readonly primaryLanguage: string;
	readonly languageCodes: readonly string[];
	readonly style: string;
	readonly gender?: string;
	readonly category: string;
	readonly labels: readonly string[];
	readonly previewUrl?: string;
	readonly sampleText: string;
	readonly isPublic: boolean;
	readonly isUserOwned: boolean;
	readonly supportedModelIds: readonly string[];
	readonly demoPitch?: number;
	readonly demoRate?: number;
}

export interface VoiceCategory {
	readonly id: string;
	readonly label: string;
	readonly count?: number;
}

export interface VoiceListQuery extends PaginationQuery {
	readonly q?: string;
	readonly language?: string;
	readonly gender?: string;
	readonly category?: string;
}

export interface VoicePreview {
	readonly voiceId: string;
	readonly audioUrl?: string;
	readonly mimeType?: string;
	readonly durationSeconds?: number;
	readonly sampleText: string;
}

export type VoiceCloneStatus = 'queued' | 'processing' | 'ready' | 'failed';

export interface VoiceClone {
	readonly id: string;
	readonly name: string;
	readonly description: string;
	readonly languageCode: string;
	readonly status: VoiceCloneStatus;
	readonly sampleCount: number;
	readonly failureReason?: string;
	readonly voiceId?: string;
	readonly createdAt: string;
	readonly updatedAt: string;
}

export interface CreateVoiceCloneInput {
	readonly name: string;
	readonly description?: string;
	readonly languageCode: string;
	readonly consentConfirmed: boolean;
	/** Exact words spoken in the recording. */
	readonly transcript: string;
	readonly files: readonly File[];
}

export interface VoiceCloneConstraints {
	readonly minFiles: number;
	readonly maxFiles: number;
	readonly maxFileSizeBytes: number;
	readonly allowedMimeTypes: readonly string[];
	readonly minDurationSeconds: number;
	readonly maxDurationSeconds: number;
}
