import { historyItemSchema, messageResponseSchema } from '#lib/schemas/index.js';
import type { PaginatedResult } from '#lib/types/api';
import type { MessageResult } from '#lib/types/auth';
import type { HistoryItem, HistoryListQuery } from '#lib/types/history';
import type { CallContext } from './auth';
import { apiClient } from './client';
import type { Result } from './result';

export async function listHistory(
	query: HistoryListQuery = {},
	ctx?: CallContext
): Promise<Result<PaginatedResult<HistoryItem>>> {
	return apiClient.requestPaginated({
		method: 'GET',
		path: '/history',
		query: {
			q: query.q,
			voiceId: query.voiceId,
			projectId: query.projectId,
			status: query.status,
			from: query.from,
			to: query.to,
			page: query.page,
			limit: query.limit,
			sort: query.sort
		},
		itemSchema: historyItemSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getHistoryItem(
	generationId: string,
	ctx?: CallContext
): Promise<Result<HistoryItem>> {
	return apiClient.request({
		method: 'GET',
		path: `/history/${encodeURIComponent(generationId)}`,
		schema: historyItemSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function deleteHistoryItem(
	generationId: string,
	ctx?: CallContext
): Promise<Result<MessageResult>> {
	return apiClient.request({
		method: 'DELETE',
		path: `/history/${encodeURIComponent(generationId)}`,
		schema: messageResponseSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}
