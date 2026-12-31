import type { ErrorCategory, FieldValidationError } from '#lib/types/api';

export interface AppApiError {
	readonly category: ErrorCategory;
	readonly code: string;
	readonly message: string;
	readonly status?: number;
	readonly requestId?: string;
	readonly retryAfterSeconds?: number;
	readonly details?: readonly FieldValidationError[];
	readonly retryable: boolean;
}

const DEFAULT_MESSAGES: Record<ErrorCategory, string> = {
	NETWORK_ERROR: 'Unable to reach the TalkingBirds server. Check your connection and try again.',
	TIMEOUT: 'The request took too long to respond. Please try again.',
	ABORTED: 'The request was cancelled.',
	UNAUTHORIZED: 'Your session has expired or you are not signed in.',
	FORBIDDEN: 'You do not have permission to perform this action.',
	NOT_FOUND: 'The requested resource could not be found.',
	VALIDATION_ERROR: 'Please review your input and correct the highlighted errors.',
	RATE_LIMITED: 'Too many requests right now. Please wait a moment and try again.',
	INSUFFICIENT_CREDITS: 'You do not have enough credits remaining for this generation.',
	FILE_TOO_LARGE: 'The uploaded file exceeds the maximum allowed size.',
	UNSUPPORTED_FILE_TYPE: 'That audio format is not supported.',
	CONFLICT: 'This conflicts with an existing record. Please adjust and try again.',
	SERVER_ERROR: 'Something went wrong on our servers. Please try again shortly.',
	CONFIGURATION_ERROR: 'Backend API configuration is missing or invalid.',
	UNKNOWN_ERROR: 'An unexpected error occurred. Please try again.'
};

const RETRYABLE_CATEGORIES = new Set<ErrorCategory>([
	'NETWORK_ERROR',
	'TIMEOUT',
	'RATE_LIMITED',
	'SERVER_ERROR'
]);

const KNOWN_CATEGORIES = new Set<ErrorCategory>([
	'NETWORK_ERROR',
	'TIMEOUT',
	'ABORTED',
	'UNAUTHORIZED',
	'FORBIDDEN',
	'NOT_FOUND',
	'VALIDATION_ERROR',
	'RATE_LIMITED',
	'INSUFFICIENT_CREDITS',
	'FILE_TOO_LARGE',
	'UNSUPPORTED_FILE_TYPE',
	'CONFLICT',
	'SERVER_ERROR',
	'CONFIGURATION_ERROR',
	'UNKNOWN_ERROR'
]);

export function sanitizeUserErrorMessage(raw: string | undefined, fallback: string): string {
	if (!raw) return fallback;
	const stripped = raw.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
	if (!stripped || stripped.length > 320) return fallback;
	// Never leak raw stack traces or SQL/ORM internals if accidentally returned.
	if (/\bat\s+\S+\s+\(|select\s+.+\s+from|stack trace|econnrefused/i.test(stripped)) {
		return fallback;
	}
	return stripped;
}

export function categorizeError(status?: number, code?: string): ErrorCategory {
	const normalizedCode = code?.trim().toUpperCase();
	if (normalizedCode && KNOWN_CATEGORIES.has(normalizedCode as ErrorCategory)) {
		return normalizedCode as ErrorCategory;
	}
	if (normalizedCode === 'PAYLOAD_TOO_LARGE') return 'FILE_TOO_LARGE';
	if (normalizedCode === 'UNSUPPORTED_MEDIA_TYPE') return 'UNSUPPORTED_FILE_TYPE';
	if (normalizedCode === 'PAYMENT_REQUIRED') return 'INSUFFICIENT_CREDITS';

	switch (status) {
		case 401:
			return 'UNAUTHORIZED';
		case 402:
			return 'INSUFFICIENT_CREDITS';
		case 403:
			return 'FORBIDDEN';
		case 404:
			return 'NOT_FOUND';
		case 409:
			return 'CONFLICT';
		case 413:
			return 'FILE_TOO_LARGE';
		case 415:
			return 'UNSUPPORTED_FILE_TYPE';
		case 400:
		case 422:
			return 'VALIDATION_ERROR';
		case 429:
			return 'RATE_LIMITED';
		default:
			if (status !== undefined && status >= 500) return 'SERVER_ERROR';
			return 'UNKNOWN_ERROR';
	}
}

export function parseRetryAfterSeconds(headerValue: string | null): number | undefined {
	if (!headerValue) return undefined;
	const trimmed = headerValue.trim();
	const seconds = Number(trimmed);
	if (Number.isFinite(seconds) && seconds >= 0) {
		return Math.ceil(seconds);
	}
	const targetTime = Date.parse(trimmed);
	if (!Number.isNaN(targetTime)) {
		const diff = Math.ceil((targetTime - Date.now()) / 1000);
		return diff > 0 ? diff : 0;
	}
	return undefined;
}

export function createApiError(input: {
	category: ErrorCategory;
	code?: string;
	message?: string;
	status?: number;
	requestId?: string;
	retryAfterSeconds?: number;
	details?: readonly FieldValidationError[];
}): AppApiError {
	const fallback = DEFAULT_MESSAGES[input.category];
	return {
		category: input.category,
		code: input.code ?? input.category,
		message: sanitizeUserErrorMessage(input.message, fallback),
		status: input.status,
		requestId: input.requestId,
		retryAfterSeconds: input.retryAfterSeconds,
		details: input.details,
		retryable: RETRYABLE_CATEGORIES.has(input.category)
	};
}

export function isAppApiError(value: unknown): value is AppApiError {
	return (
		typeof value === 'object' &&
		value !== null &&
		'category' in value &&
		'code' in value &&
		'message' in value &&
		'retryable' in value
	);
}
