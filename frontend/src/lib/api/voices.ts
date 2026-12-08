import {
	s,
	voiceCategorySchema,
	voicePreviewSchema,
	voiceSchema
} from '#lib/schemas/index.js';
import type { PaginatedResult } from '#lib/types/api';
import type {
	Voice,
	VoiceCategory,
	VoiceListQuery,
	VoicePreview
} from '#lib/types/voice';
import type { CallContext } from './auth';
import { apiClient } from './client';
import type { Result } from './result';

export async function listVoices(
	query: VoiceListQuery = {},
	ctx?: CallContext
): Promise<Result<PaginatedResult<Voice>>> {
	return apiClient.requestPaginated({
		method: 'GET',
		path: '/voices',
		query: {
			q: query.q,
			language: query.language,
			gender: query.gender,
			category: query.category,
			page: query.page,
			limit: query.limit,
			sort: query.sort
		},
		itemSchema: voiceSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getVoice(voiceId: string, ctx?: CallContext): Promise<Result<Voice>> {
	return apiClient.request({
		method: 'GET',
		path: `/voices/${encodeURIComponent(voiceId)}`,
		schema: voiceSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getVoicePreview(
	voiceId: string,
	ctx?: CallContext
): Promise<Result<VoicePreview>> {
	return apiClient.request({
		method: 'GET',
		path: `/voices/${encodeURIComponent(voiceId)}/preview`,
		schema: voicePreviewSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function listVoiceCategories(
	ctx?: CallContext
): Promise<Result<VoiceCategory[]>> {
	return apiClient.request({
		method: 'GET',
		path: '/voices/categories',
		schema: s.array(voiceCategorySchema),
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}
