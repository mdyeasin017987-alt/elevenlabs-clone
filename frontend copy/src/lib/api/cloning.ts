import {
	apiErrorEnvelopeSchema,
	apiSuccessEnvelopeSchema,
	messageResponseSchema,
	s,
	voiceCloneSchema
} from '#lib/schemas/index.js';
import type { MessageResult } from '#lib/types/auth';
import type {
	CreateVoiceCloneInput,
	VoiceClone,
	VoiceCloneConstraints
} from '#lib/types/voice';
import type { CallContext } from './auth';
import { apiClient } from './client';
import { getApiConfig, joinApiUrl } from './config';
import { categorizeError, createApiError, parseRetryAfterSeconds } from './errors';
import { err, ok, type Result } from './result';

export const DEFAULT_CLONE_CONSTRAINTS: VoiceCloneConstraints = {
	minFiles: 1,
	maxFiles: 5,
	maxFileSizeBytes: 10 * 1024 * 1024,
	allowedMimeTypes: [
		'audio/wav',
		'audio/x-wav',
		'audio/mpeg',
		'audio/mp3',
		'audio/mp4',
		'audio/x-m4a',
		'audio/ogg',
		'audio/webm'
	],
	minDurationSeconds: 10,
	maxDurationSeconds: 180
};

export interface CreateCloneOptions extends CallContext {
	readonly onUploadProgress?: (percent: number) => void;
}

export async function listVoiceClones(ctx?: CallContext): Promise<Result<VoiceClone[]>> {
	return apiClient.request({
		method: 'GET',
		path: '/voices/clones',
		schema: s.array(voiceCloneSchema),
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getVoiceClone(
	voiceId: string,
	ctx?: CallContext
): Promise<Result<VoiceClone>> {
	return apiClient.request({
		method: 'GET',
		path: `/voices/clones/${encodeURIComponent(voiceId)}`,
		schema: voiceCloneSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function deleteVoiceClone(
	voiceId: string,
	ctx?: CallContext
): Promise<Result<MessageResult>> {
	return apiClient.request({
		method: 'DELETE',
		path: `/voices/clones/${encodeURIComponent(voiceId)}`,
		schema: messageResponseSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

function buildCloneFormData(input: CreateVoiceCloneInput): FormData {
	const form = new FormData();
	form.append('name', input.name.trim());
	if (input.description?.trim()) {
		form.append('description', input.description.trim());
	}
	form.append('languageCode', input.languageCode);
	form.append('consentConfirmed', String(input.consentConfirmed));
	for (const file of input.files) {
		form.append('files', file);
	}
	return form;
}

function uploadCloneWithXhr(
	url: string,
	formData: FormData,
	onProgress: (percent: number) => void,
	signal?: AbortSignal
): Promise<Result<VoiceClone>> {
	return new Promise((resolve) => {
		const xhr = new XMLHttpRequest();
		xhr.open('POST', url, true);
		xhr.withCredentials = true;
		xhr.timeout = 60_000;
		xhr.setRequestHeader('Accept', 'application/json');

		const cleanup = () => {
			signal?.removeEventListener('abort', onAbort);
		};
		const onAbort = () => {
			xhr.abort();
		};
		if (signal) {
			if (signal.aborted) {
				resolve(err(createApiError({ category: 'ABORTED' })));
				return;
			}
			signal.addEventListener('abort', onAbort, { once: true });
		}

		xhr.upload.onprogress = (event) => {
			if (event.lengthComputable && event.total > 0) {
				const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
				onProgress(pct);
			}
		};

		xhr.onload = () => {
			cleanup();
			let parsedJson: unknown = null;
			try {
				parsedJson = xhr.responseText ? JSON.parse(xhr.responseText) : null;
			} catch {
				resolve(
					err(
						createApiError({
							category: 'SERVER_ERROR',
							code: 'MALFORMED_JSON',
							message: 'Server returned an unreadable response.',
							status: xhr.status
						})
					)
				);
				return;
			}

			if (xhr.status >= 200 && xhr.status < 300) {
				const env = apiSuccessEnvelopeSchema(voiceCloneSchema).parse(parsedJson);
				if (!env.ok) {
					resolve(
						err(
							createApiError({
								category: 'SERVER_ERROR',
								code: 'INVALID_RESPONSE_SHAPE',
								status: xhr.status
							})
						)
					);
					return;
				}
				resolve(ok(env.value.data, env.value.meta));
				return;
			}

			const errEnv = apiErrorEnvelopeSchema.parse(parsedJson);
			const retryAfter = parseRetryAfterSeconds(xhr.getResponseHeader('retry-after'));
			if (errEnv.ok) {
				resolve(
					err(
						createApiError({
							category: categorizeError(xhr.status, errEnv.value.error.code),
							code: errEnv.value.error.code,
							message: errEnv.value.error.message,
							status: xhr.status,
							requestId: errEnv.value.error.requestId,
							retryAfterSeconds: retryAfter,
							details: errEnv.value.error.details
						})
					)
				);
				return;
			}
			resolve(
				err(
					createApiError({
						category: categorizeError(xhr.status),
						status: xhr.status,
						retryAfterSeconds: retryAfter
					})
				)
			);
		};

		xhr.ontimeout = () => {
			cleanup();
			resolve(err(createApiError({ category: 'TIMEOUT' })));
		};
		xhr.onabort = () => {
			cleanup();
			resolve(err(createApiError({ category: 'ABORTED' })));
		};
		xhr.onerror = () => {
			cleanup();
			resolve(err(createApiError({ category: 'NETWORK_ERROR' })));
		};

		xhr.send(formData);
	});
}

export async function createVoiceClone(
	input: CreateVoiceCloneInput,
	options?: CreateCloneOptions
): Promise<Result<VoiceClone>> {
	const formData = buildCloneFormData(input);
	const config = getApiConfig();

	if (
		!config.isMockMode &&
		!config.configError &&
		options?.onUploadProgress &&
		typeof XMLHttpRequest !== 'undefined' &&
		!options.fetchImpl
	) {
		const targetUrl = joinApiUrl(config.apiBaseUrl, '/voices/clones');
		return uploadCloneWithXhr(
			targetUrl,
			formData,
			options.onUploadProgress,
			options.signal
		);
	}

	return apiClient.request({
		method: 'POST',
		path: '/voices/clones',
		body: formData,
		timeoutMs: 60_000,
		schema: voiceCloneSchema,
		signal: options?.signal,
		fetchImpl: options?.fetchImpl,
		mockSessionHint: options?.mockSessionHint
	});
}
