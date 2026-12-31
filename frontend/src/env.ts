import { defineEnvVars } from '@sveltejs/kit/env';

export type AppEnv = 'development' | 'staging' | 'production';
export type ApiMode = 'live' | 'mock';

const VALID_APP_ENVS = new Set<AppEnv>(['development', 'staging', 'production']);
const VALID_API_MODES = new Set<ApiMode>(['live', 'mock']);

function trimOptional(value: string | undefined): string | undefined {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

function validateApiBaseUrl(value: string | undefined): string | undefined {
	const raw = trimOptional(value);
	if (!raw) return undefined;

	// Allow absolute http(s) URLs or root-relative proxy paths (e.g., /api/v1).
	if (raw.startsWith('/')) {
		if (raw.startsWith('//')) {
			throw new Error('Invalid PUBLIC_API_BASE_URL: protocol-relative "//" paths are not allowed.');
		}
		return raw.replace(/\/+$/, '') || '/';
	}

	let parsed: URL;
	try {
		parsed = new URL(raw);
	} catch {
		throw new Error(
			`Invalid PUBLIC_API_BASE_URL "${raw}". Provide a valid http(s) URL such as http://localhost:3000/api/v1.`
		);
	}

	if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
		throw new Error('Invalid PUBLIC_API_BASE_URL: protocol must be http: or https:.');
	}

	return parsed.toString().replace(/\/+$/, '');
}

function validateAppEnv(value: string | undefined): AppEnv | undefined {
	const raw = trimOptional(value);
	if (!raw) return undefined;
	if (!VALID_APP_ENVS.has(raw as AppEnv)) {
		throw new Error(
			`Invalid PUBLIC_APP_ENV "${raw}". Expected one of: development, staging, production.`
		);
	}
	return raw as AppEnv;
}

function validateApiMode(value: string | undefined): ApiMode | undefined {
	const raw = trimOptional(value);
	if (!raw) return undefined;
	if (!VALID_API_MODES.has(raw as ApiMode)) {
		throw new Error(`Invalid PUBLIC_API_MODE "${raw}". Expected one of: live, mock.`);
	}
	return raw as ApiMode;
}

export const variables = defineEnvVars({
	PUBLIC_API_BASE_URL: {
		public: true,
		static: false,
		description: 'Base URL for the NestJS backend API (for example http://localhost:3000/api/v1).',
		schema: validateApiBaseUrl
	},
	PUBLIC_APP_ENV: {
		public: true,
		static: false,
		description: 'Deployment environment: development, staging, or production.',
		schema: validateAppEnv
	},
	PUBLIC_API_MODE: {
		public: true,
		static: false,
		description: 'API execution mode: live (real NestJS backend) or mock (explicit local demo mode).',
		schema: validateApiMode
	},
	DATABASE_URL: {
		public: false,
		static: false,
		description: 'PostgreSQL connection string used by server-side payment verification.',
		schema: trimOptional
	},
	PUBLIC_SENTRY_DSN: {
		public: true,
		static: false,
		description: 'Sentry DSN for browser and SvelteKit server-side error reporting.',
		schema: trimOptional
	},
	PUBLIC_SENTRY_RELEASE: {
		public: true,
		static: false,
		description: 'Optional Sentry release identifier exposed to browser events.',
		schema: trimOptional
	},
	PUBLIC_POSTHOG_PROJECT_TOKEN: {
		public: true,
		static: false,
		description: 'PostHog project token (public). When unset, PostHog is not initialized.',
		schema: trimOptional
	},
	PUBLIC_POSTHOG_HOST: {
		public: true,
		static: false,
		description: 'PostHog API host, for example https://us.i.posthog.com or https://eu.i.posthog.com.',
		schema: trimOptional
	}
});
