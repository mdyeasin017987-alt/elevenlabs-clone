import { ttsAudioAssetSchema, ttsGenerationSchema } from '#lib/schemas/index.js';
import type {
	CreateTtsGenerationInput,
	TtsAudioAsset,
	TtsGeneration
} from '#lib/types/tts';
import type { CallContext } from './auth';
import { apiClient } from './client';
import type { Result } from './result';

export async function createTtsGeneration(
	input: CreateTtsGenerationInput,
	ctx?: CallContext
): Promise<Result<TtsGeneration>> {
	return apiClient.request({
		method: 'POST',
		path: '/tts/generations',
		body: input,
		idempotencyKey: input.idempotencyKey,
		schema: ttsGenerationSchema,
		timeoutMs: ctx?.timeoutMs,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getTtsGenerationFile(
	generationId: string,
	ctx?: CallContext
): Promise<Result<Blob>> {
	return apiClient.requestBlob({
		method: 'GET',
		path: `/tts/generations/${encodeURIComponent(generationId)}/file`,
		timeoutMs: ctx?.timeoutMs,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl
	});
}

export async function getTtsGeneration(
	generationId: string,
	ctx?: CallContext
): Promise<Result<TtsGeneration>> {
	return apiClient.request({
		method: 'GET',
		path: `/tts/generations/${encodeURIComponent(generationId)}`,
		schema: ttsGenerationSchema,
		retries: 1,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getTtsGenerationAudio(
	generationId: string,
	ctx?: CallContext
): Promise<Result<TtsAudioAsset>> {
	return apiClient.request({
		method: 'GET',
		path: `/tts/generations/${encodeURIComponent(generationId)}/audio`,
		schema: ttsAudioAssetSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function cancelTtsGeneration(
	generationId: string,
	ctx?: CallContext
): Promise<Result<TtsGeneration>> {
	return apiClient.request({
		method: 'POST',
		path: `/tts/generations/${encodeURIComponent(generationId)}/cancel`,
		schema: ttsGenerationSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}
