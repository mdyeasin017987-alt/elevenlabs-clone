import { s, ttsModelSchema } from '#lib/schemas/index.js';
import type { TtsModel } from '#lib/types/tts';
import type { CallContext } from './auth';
import { apiClient } from './client';
import type { Result } from './result';

export async function listModels(ctx?: CallContext): Promise<Result<TtsModel[]>> {
	return apiClient.request({
		method: 'GET',
		path: '/models',
		schema: s.array(ttsModelSchema),
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getModel(modelId: string, ctx?: CallContext): Promise<Result<TtsModel>> {
	return apiClient.request({
		method: 'GET',
		path: `/models/${encodeURIComponent(modelId)}`,
		schema: ttsModelSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}
