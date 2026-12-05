import type { PaginationQuery } from './api';

export interface UsageSummary {
	readonly planId: string;
	readonly planName: string;
	readonly creditsRemaining: number;
	readonly creditsUsed: number;
	readonly creditsLimit: number;
	readonly charactersUsedThisMonth: number;
	readonly charactersLimit: number;
	readonly pendingCredits: number;
	readonly resetAt: string;
	readonly resetTimezone: string;
}

export type UsageLedgerType = 'tts_generation' | 'refund' | 'grant' | 'adjustment';
export type UsageLedgerStatus = 'pending' | 'settled' | 'refunded';

export interface UsageLedgerEntry {
	readonly id: string;
	readonly type: UsageLedgerType;
	readonly status: UsageLedgerStatus;
	readonly creditsDelta: number;
	readonly characters: number;
	readonly description: string;
	readonly generationId?: string;
	readonly createdAt: string;
}

export interface UsageHistoryQuery extends PaginationQuery {
	readonly type?: UsageLedgerType;
}

export interface UsageEstimateInput {
	readonly text: string;
	readonly modelId: string;
	readonly voiceId?: string;
}

export interface UsageEstimate {
	readonly characterCount: number;
	readonly estimatedCredits: number;
	readonly sufficientCredits: boolean;
	readonly creditsRemaining: number;
}
