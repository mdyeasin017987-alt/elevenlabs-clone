import {
	usageEstimateSchema,
	usageLedgerEntrySchema,
	usageSummarySchema
} from '#lib/schemas/index.js';
import type { PaginatedResult } from '#lib/types/api';
import type {
	UsageEstimate,
	UsageEstimateInput,
	UsageHistoryQuery,
	UsageLedgerEntry,
	UsageSummary
} from '#lib/types/usage';
import type { CallContext } from './auth';
import { apiClient } from './client';
import type { Result } from './result';

export async function getUsageSummary(ctx?: CallContext): Promise<Result<UsageSummary>> {
	return apiClient.request({
		method: 'GET',
		path: '/usage/me',
		schema: usageSummarySchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getUsageHistory(
	query: UsageHistoryQuery = {},
	ctx?: CallContext
): Promise<Result<PaginatedResult<UsageLedgerEntry>>> {
	return apiClient.requestPaginated({
		method: 'GET',
		path: '/usage/history',
		query: {
			page: query.page,
			limit: query.limit,
			sort: query.sort,
			type: query.type
		},
		itemSchema: usageLedgerEntrySchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function estimateUsage(
	input: UsageEstimateInput,
	ctx?: CallContext
): Promise<Result<UsageEstimate>> {
	return apiClient.request({
		method: 'GET',
		path: '/usage/estimate',
		query: {
			text: input.text,
			modelId: input.modelId,
			voiceId: input.voiceId
		},
		schema: usageEstimateSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}
