import type { ResponseMeta } from '#lib/types/api';
import type { AppApiError } from './errors';

export type Result<T> =
	| { readonly ok: true; readonly data: T; readonly meta?: ResponseMeta }
	| { readonly ok: false; readonly error: AppApiError };

export function ok<T>(data: T, meta?: ResponseMeta): Result<T> {
	return { ok: true, data, meta };
}

export function err<T = never>(error: AppApiError): Result<T> {
	return { ok: false, error };
}
