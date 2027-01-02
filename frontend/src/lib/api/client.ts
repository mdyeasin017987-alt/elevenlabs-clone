import { handleMockRequest } from '#lib/mocks/adapter';
import {
	apiErrorEnvelopeSchema,
	apiPaginatedEnvelopeSchema,
	apiSuccessEnvelopeSchema
} from '#lib/schemas/api';
import { clearAccessToken, getAccessToken, setAccessToken, withRefreshLock } from './token';
import type { Schema } from '#lib/schemas/schema';
import type { PaginatedResult } from '#lib/types/api';
import { getApiConfig, joinApiUrl, type ResolvedApiConfig } from './config';
import {
	categorizeError,
	createApiError,
	parseRetryAfterSeconds,
	type AppApiError
} from './errors';
import { appendQueryParams, type QueryParamValue } from './query';
import { err, ok, type Result } from './result';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface RequestOptions<T> {
	readonly method?: HttpMethod;
	readonly path: string;
	readonly query?: Record<string, QueryParamValue>;
	readonly body?: unknown;
	readonly headers?: Record<string, string>;
	readonly idempotencyKey?: string;
	readonly signal?: AbortSignal;
	readonly timeoutMs?: number;
	readonly retries?: number;
	readonly schema?: Schema<T>;
	readonly fetchImpl?: typeof fetch;
	readonly skipAuthHandler?: boolean;
	readonly mockSessionHint?: boolean;
	readonly responseType?: 'blob';
}

export interface ApiClientDependencies {
	readonly getConfig?: () => ResolvedApiConfig;
	readonly fetchImpl?: typeof fetch;
	readonly onUnauthorized?: (error: AppApiError) => void;
}

type RefreshOutcome = 'ok' | 'expired' | 'unavailable';

let refreshInFlight: Promise<RefreshOutcome> | null = null;

function refreshAccessToken(
	fetchFn: typeof fetch,
	config: ResolvedApiConfig
): Promise<RefreshOutcome> {
	if (refreshInFlight) return refreshInFlight;

	const run = async (): Promise<RefreshOutcome> => {
		try {
			const response = await fetchFn(joinApiUrl(config.apiBaseUrl, '/auth/refresh'), {
				method: 'POST',
				headers: { Accept: 'application/json' },
				credentials: 'include'
			});
			if (response.status === 401) {
				clearAccessToken();
				return 'expired';
			}
			if (!response.ok) return 'unavailable';

			const json = (await response.json()) as {
				data?: { accessToken?: string };
				accessToken?: string;
			};
			const token = json?.data?.accessToken ?? json?.accessToken;
			if (typeof token !== 'string' || !token) return 'unavailable';

			setAccessToken(token);
			return 'ok';
		} catch {
			return 'unavailable';
		}
	};

	refreshInFlight = withRefreshLock(run).finally(() => {
		refreshInFlight = null;
	});
	return refreshInFlight;
}
const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_GET_RETRIES = 2;

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
	return new Promise((resolve, reject) => {
		if (signal?.aborted) {
			reject(new DOMException('Aborted', 'AbortError'));
			return;
		}
		const timer = setTimeout(() => {
			signal?.removeEventListener('abort', onAbort);
			resolve();
		}, ms);
		function onAbort() {
			clearTimeout(timer);
			reject(new DOMException('Aborted', 'AbortError'));
		}
		signal?.addEventListener('abort', onAbort, { once: true });
	});
}

function isRetryableStatus(status: number | undefined): boolean {
	return status === 502 || status === 503 || status === 504;
}

function parseEnvelopeResponse<T>(
	status: number,
	rawJson: unknown,
	dataSchema?: Schema<T>,
	retryAfterHeader?: string | null
): Result<T> {
	const retryAfterSeconds = parseRetryAfterSeconds(retryAfterHeader ?? null);

	if (status >= 200 && status < 300) {
		const envelopeSchema = dataSchema
			? apiSuccessEnvelopeSchema(dataSchema)
			: undefined;

		if (envelopeSchema) {
			const parsed = envelopeSchema.parse(rawJson);
			if (!parsed.ok) {
				return err(
					createApiError({
						category: 'SERVER_ERROR',
						code: 'INVALID_RESPONSE_SHAPE',
						message: `Unexpected response format from server (${parsed.issues[0]?.path ?? 'payload'}).`,
						status
					})
				);
			}
			return ok(parsed.value.data, parsed.value.meta);
		}

		if (
			typeof rawJson === 'object' &&
			rawJson !== null &&
			'success' in rawJson &&
			(rawJson as { success: unknown }).success === true &&
			'data' in rawJson
		) {
			const env = rawJson as { data: T; meta?: { requestId?: string; timestamp?: string } };
			return ok(env.data, env.meta);
		}

		return ok(rawJson as T);
	}

	const errorEnv = apiErrorEnvelopeSchema.parse(rawJson);
	if (errorEnv.ok) {
		const payload = errorEnv.value.error;
		const category = categorizeError(status, payload.code);
		return err(
			createApiError({
				category,
				code: payload.code,
				message: payload.message,
				status,
				requestId: payload.requestId,
				retryAfterSeconds,
				details: payload.details
			})
		);
	}

	const category = categorizeError(status);
	return err(
		createApiError({
			category,
			status,
			retryAfterSeconds
		})
	);
}

export function createApiClient(deps: ApiClientDependencies = {}) {
	const resolveConfig = deps.getConfig ?? getApiConfig;
	let unauthorizedHandler = deps.onUnauthorized;

	function setUnauthorizedHandler(handler: ((error: AppApiError) => void) | undefined) {
		unauthorizedHandler = handler;
	}

	async function executeRaw<T>(
		options: RequestOptions<T>,
		parsePayload: (status: number, rawJson: unknown, retryAfter: string | null) => Result<T>
	): Promise<Result<T>> {
		const config = resolveConfig();
		const method = options.method ?? 'GET';
		const pathWithQuery = appendQueryParams(options.path, options.query);

		// Explicit mock mode: deterministic local adapter, only used when PUBLIC_API_MODE=mock.
		if (config.isMockMode && !options.fetchImpl && !deps.fetchImpl) {
			if (options.signal?.aborted) {
				return err(createApiError({ category: 'ABORTED' }));
			}
			const mockRes = await handleMockRequest({
				method,
				pathWithQuery,
				body: options.body,
				headers: options.headers,
				mockSessionHint: options.mockSessionHint
			});
			const result = parsePayload(mockRes.status, mockRes.body, null);
			if (!result.ok && result.error.category === 'UNAUTHORIZED' && !options.skipAuthHandler) {
				unauthorizedHandler?.(result.error);
			}
			return result;
		}

		if (config.configError) {
			return err(
				createApiError({
					category: 'CONFIGURATION_ERROR',
					message: config.configError
				})
			);
		}

		const fetchFn = options.fetchImpl ?? deps.fetchImpl ?? globalThis.fetch;
		const targetUrl = joinApiUrl(config.apiBaseUrl, pathWithQuery);
		const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
		// Strict rule: never auto-retry non-idempotent POST/PATCH/DELETE calls.
		const maxAttempts =
			method === 'GET' ? 1 + Math.min(options.retries ?? MAX_GET_RETRIES, 3) : 1;
        		
		let authRetried = false;
		for (let attempt = 0; attempt < maxAttempts; attempt++) {
			const timeoutController = new AbortController();
			let timedOut = false;

			const timeoutId = setTimeout(() => {
				timedOut = true;
				timeoutController.abort();
			}, timeoutMs);

			const onExternalAbort = () => timeoutController.abort();
			if (options.signal) {
				if (options.signal.aborted) {
					clearTimeout(timeoutId);
					return err(createApiError({ category: 'ABORTED' }));
				}
				options.signal.addEventListener('abort', onExternalAbort, { once: true });
			}

			try {
				const headers = new Headers(options.headers);
				         if (typeof window !== 'undefined') {
                    				const accessToken = getAccessToken();
				if (accessToken) {
					headers.set('Authorization', `Bearer ${accessToken}`);
				}
				}
				headers.set('Accept', 'application/json');

				if (options.idempotencyKey) {
					headers.set('Idempotency-Key', options.idempotencyKey);
				}

				let requestBody: BodyInit | undefined;
				if (options.body instanceof FormData) {
					requestBody = options.body;
				} else if (options.body !== undefined) {
					if (!headers.has('Content-Type')) {
						headers.set('Content-Type', 'application/json');
					}
					requestBody =
						typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
				}

				const response = await fetchFn(targetUrl, {
					method,
					headers,
					body: method === 'GET' ? undefined : requestBody,
					credentials: 'include',
					signal: timeoutController.signal
				});

				clearTimeout(timeoutId);
				options.signal?.removeEventListener('abort', onExternalAbort);

				const contentType = response.headers.get('content-type') ?? '';
				const retryAfter = response.headers.get('retry-after');
				let rawJson: unknown = null;

				if (response.status !== 204 && options.responseType === 'blob' && response.ok) {
					rawJson = await response.blob();
				} else if (response.status !== 204) {
					const rawText = await response.text();
					if (rawText) {
						if (contentType && !contentType.toLowerCase().includes('json')) {
							const result = err<T>(
								createApiError({
									category: categorizeError(response.status),
									status: response.status,
									retryAfterSeconds: parseRetryAfterSeconds(retryAfter)
								})
							);
							if (attempt < maxAttempts - 1 && isRetryableStatus(response.status)) {
								await sleep(250 * 2 ** attempt, options.signal);
								continue;
							}
							return result;
						}
						try {
							rawJson = JSON.parse(rawText);
						} catch {
							return err(
								createApiError({
									category: 'SERVER_ERROR',
									code: 'MALFORMED_JSON',
									message: 'Server returned an unreadable response.',
									status: response.status
								})
							);
						}
					}
				}

				const parsed = parsePayload(response.status, rawJson, retryAfter);
				if (!parsed.ok) {
					if (attempt < maxAttempts - 1 && isRetryableStatus(response.status)) {
						await sleep(250 * 2 ** attempt, options.signal);
						continue;
					}
					if (parsed.error.category === 'UNAUTHORIZED' && !options.skipAuthHandler) {
						if (!authRetried) {
	authRetried = true;
	const outcome = await refreshAccessToken(fetchFn, config);
	if (outcome === 'ok') {
		attempt--;
		continue;
	}
	if (outcome === 'unavailable') {
		return err(createApiError({ category: 'NETWORK_ERROR' }));
	}
}
						unauthorizedHandler?.(parsed.error);
					}
				}
				return parsed;
			} catch (thrown) {
				clearTimeout(timeoutId);
				options.signal?.removeEventListener('abort', onExternalAbort);

				if (options.signal?.aborted) {
					return err(createApiError({ category: 'ABORTED' }));
				}

				const category = timedOut ? 'TIMEOUT' : 'NETWORK_ERROR';
				if (attempt < maxAttempts - 1) {
					await sleep(250 * 2 ** attempt, options.signal).catch(() => undefined);
					if (options.signal?.aborted) {
						return err(createApiError({ category: 'ABORTED' }));
					}
					continue;
				}
				return err(createApiError({ category }));
			}
		}

		return err(createApiError({ category: 'UNKNOWN_ERROR' }));
	}

	async function request<T>(options: RequestOptions<T>): Promise<Result<T>> {
		return executeRaw(options, (status, rawJson, retryAfter) =>
			parseEnvelopeResponse(status, rawJson, options.schema, retryAfter)
		);
	}

	async function requestBlob(options: Omit<RequestOptions<Blob>, 'schema'>): Promise<Result<Blob>> {
		return executeRaw(
			{ ...options, responseType: 'blob' },
			(status, rawJson, retryAfter) => {
				if (status >= 200 && status < 300) return ok(rawJson as Blob);
				return parseEnvelopeResponse<Blob>(status, rawJson, undefined, retryAfter);
			}
		);
	}

	async function requestPaginated<T>(
		options: Omit<RequestOptions<T>, 'schema'> & { readonly itemSchema: Schema<T> }
	): Promise<Result<PaginatedResult<T>>> {
		return executeRaw<PaginatedResult<T>>(
			{ ...options, schema: undefined },
			(status, rawJson, retryAfter) => {
				if (status >= 200 && status < 300) {
					const paginatedSchema = apiPaginatedEnvelopeSchema(options.itemSchema);
					const parsed = paginatedSchema.parse(rawJson);
					if (!parsed.ok) {
						return err(
							createApiError({
								category: 'SERVER_ERROR',
								code: 'INVALID_RESPONSE_SHAPE',
								message: `Unexpected paginated response format (${parsed.issues[0]?.path ?? 'payload'}).`,
								status
							})
						);
					}
					return ok(
						{
							items: parsed.value.data,
							pagination: parsed.value.meta
						},
						parsed.value.meta
					);
				}
				return parseEnvelopeResponse<PaginatedResult<T>>(status, rawJson, undefined, retryAfter);
			}
		);
	}

	return {
		request,
		requestBlob,
		requestPaginated,
		setUnauthorizedHandler
	};
}

export const apiClient = createApiClient();
