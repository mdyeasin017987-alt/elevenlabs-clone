import { dev } from '$app/env';
import { PUBLIC_API_BASE_URL, PUBLIC_API_MODE, PUBLIC_APP_ENV } from '$app/env/public';
import type { ApiMode, AppEnv } from '../../env';

export interface ResolvedApiConfig {
	readonly appEnv: AppEnv;
	readonly apiMode: ApiMode;
	readonly isMockMode: boolean;
	readonly apiBaseUrl: string;
	readonly configError?: string;
}

export function normalizeApiBaseUrl(raw: string): string {
	const trimmed = raw.trim();
	if (!trimmed) return '';
	if (trimmed.startsWith('/')) {
		return trimmed.replace(/\/+$/, '') || '/';
	}
	return trimmed.replace(/\/+$/, '');
}

/**
 * Joins a normalized API base URL (e.g. `http://localhost:3000/api/v1`) and endpoint path
 * (e.g. `/voices` or `/api/v1/voices`) without duplicate slashes or duplicate `/api/v1`.
 */
export function joinApiUrl(baseUrl: string, path: string): string {
	const cleanBase = normalizeApiBaseUrl(baseUrl);
	const cleanPath = path.startsWith('/') ? path : `/${path}`;

	if (!cleanBase) return cleanPath;
	if (cleanBase === '/') return cleanPath;

	// Avoid `/api/v1/api/v1/...` if a caller passes a version-prefixed path.
	if (cleanBase.endsWith('/api/v1') && (cleanPath === '/api/v1' || cleanPath.startsWith('/api/v1/'))) {
		const stripped = cleanPath.slice('/api/v1'.length) || '/';
		return stripped === '/' ? cleanBase : `${cleanBase}${stripped}`;
	}

	return `${cleanBase}${cleanPath}`;
}

export function resolveApiConfigFromValues(values: {
	readonly apiBaseUrl?: string;
	readonly appEnv?: AppEnv;
	readonly apiMode?: ApiMode;
	readonly isDev?: boolean;
}): ResolvedApiConfig {
	const appEnv: AppEnv = values.appEnv ?? (values.isDev ? 'development' : 'production');
	// Mock mode must be explicitly opted into via PUBLIC_API_MODE=mock.
	const apiMode: ApiMode = values.apiMode ?? 'live';

	if (appEnv === 'production' && apiMode === 'mock') {
		throw new Error(
			'Configuration error: PUBLIC_API_MODE=mock is forbidden when PUBLIC_APP_ENV=production.'
		);
	}

	const apiBaseUrl = values.apiBaseUrl ? normalizeApiBaseUrl(values.apiBaseUrl) : '';
	const isMockMode = apiMode === 'mock';

	let configError: string | undefined;
	if (!isMockMode && !apiBaseUrl) {
		configError =
			'PUBLIC_API_BASE_URL is not configured. Set PUBLIC_API_BASE_URL to your NestJS API URL (for example http://localhost:3000/api/v1) or enable PUBLIC_API_MODE=mock in local development.';
	}

	return {
		appEnv,
		apiMode,
		isMockMode,
		apiBaseUrl,
		configError
	};
}

export function getApiConfig(): ResolvedApiConfig {
	return resolveApiConfigFromValues({
		apiBaseUrl: PUBLIC_API_BASE_URL,
		appEnv: PUBLIC_APP_ENV,
		apiMode: PUBLIC_API_MODE,
		isDev: dev
	});
}
