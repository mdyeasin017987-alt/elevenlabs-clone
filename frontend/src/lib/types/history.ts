import type { PaginationQuery } from './api';
import type { TtsGenerationStatus, TtsOutputFormat } from './tts';

export type HistoryStatusFilter = 'all' | TtsGenerationStatus;

export interface HistoryItem {
	readonly id: string;
	readonly generationId: string;
	readonly title: string;
	readonly textPreview: string;
	readonly fullText: string;
	readonly voiceId: string;
	readonly voiceName: string;
	readonly modelId: string;
	readonly modelName: string;
	readonly languageCode: string;
	readonly status: TtsGenerationStatus;
	readonly outputFormat: TtsOutputFormat;
	readonly durationSeconds?: number;
	readonly audioUrl?: string;
	readonly canDownload: boolean;
	readonly projectId?: string;
	readonly projectTitle?: string;
	readonly creditsCharged?: number;
	readonly createdAt: string;
}

export interface HistoryListQuery extends PaginationQuery {
	readonly q?: string;
	readonly voiceId?: string;
	readonly projectId?: string;
	readonly status?: TtsGenerationStatus;
	readonly from?: string;
	readonly to?: string;
}
