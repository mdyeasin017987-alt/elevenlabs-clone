import { getApiConfig } from '#lib/api/config';
import * as Sentry from '@sentry/sveltekit';
import { sequence, type Handle, type HandleServerError } from '@sveltejs/kit/hooks';
import { PUBLIC_APP_ENV, PUBLIC_SENTRY_DSN, PUBLIC_SENTRY_RELEASE } from '$app/env/public';

Sentry.init({
	dsn: PUBLIC_SENTRY_DSN || undefined,
	environment: PUBLIC_APP_ENV,
	release: PUBLIC_SENTRY_RELEASE || undefined,
	tracesSampleRate: PUBLIC_APP_ENV === 'production' ? 0.1 : 1
});

// Validate environment config on server module load so production+mock fails immediately.
getApiConfig();

const appHandle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('X-Frame-Options', 'SAMEORIGIN');
	return response;
};

export const handle = sequence(Sentry.sentryHandle(), appHandle);

export const handleError: HandleServerError = Sentry.handleErrorWithSentry(({ error, kind }) => {
	if (kind === 'framework' && error.status === 404) {
		return {
			message: 'The page you requested could not be found.',
			code: 'NOT_FOUND'
		};
	}

	// Never expose internal stack traces or secrets to the browser.
	console.error('[vocalis-ssr-error]', error instanceof Error ? error.message : 'Unknown error');
	return {
		message: 'Something went wrong while loading this page.',
		code: 'INTERNAL_ERROR'
	};
});
