export type ErrorCategory =
	| 'NETWORK_ERROR'
	| 'TIMEOUT'
	| 'ABORTED'
	| 'UNAUTHORIZED'
	| 'FORBIDDEN'
	| 'NOT_FOUND'
	| 'VALIDATION_ERROR'
	| 'RATE_LIMITED'
	| 'INSUFFICIENT_CREDITS'
	| 'FILE_TOO_LARGE'
	| 'UNSUPPORTED_FILE_TYPE'
	| 'CONFLICT'
	| 'SERVER_ERROR'
	| 'CONFIGURATION_ERROR'
	| 'UNKNOWN_ERROR';

export interface FieldValidationError {
	readonly field?: string;
	readonly message: string;
	readonly code?: string;
}

export interface ResponseMeta {
	readonly requestId?: string;
	readonly timestamp?: string;
}

export interface PaginationMeta extends ResponseMeta {
	readonly page: number;
	readonly limit: number;
	readonly total: number;
	readonly totalPages: number;
}

export interface ApiSuccessEnvelope<T, M extends ResponseMeta = ResponseMeta> {
	readonly success: true;
	readonly data: T;
	readonly meta?: M;
}

export interface ApiErrorPayload {
	readonly code: string;
	readonly message: string;
	readonly details?: readonly FieldValidationError[];
	readonly requestId?: string;
}

export interface ApiErrorEnvelope {
	readonly success: false;
	readonly error: ApiErrorPayload;
}

export interface PaginatedResult<T> {
	readonly items: T[];
	readonly pagination: PaginationMeta;
}

export interface PaginationQuery {
	readonly page?: number;
	readonly limit?: number;
	readonly sort?: string;
}
