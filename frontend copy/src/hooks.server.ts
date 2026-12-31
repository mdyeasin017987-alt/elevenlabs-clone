import { getApiConfig } from '#lib/api/config';
import { getPostHogClient } from '#lib/server/posthog';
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

// PostHog Logs: emit and move on; delivery is batched in the background and drained at shutdown.
getPostHogClient()?.logger.info('server_started', { app_env: PUBLIC_APP_ENV });

const appHandle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('X-Frame-Options', 'SAMEORIGIN');
	return response;
};

export const handle = sequence(Sentry.sentryHandle(), appHandle);

export const handleError: HandleServerError = Sentry.handleErrorWithSentry(async ({ error, event, kind }) => {
	// Report unexpected server errors (not 404s) to PostHog.
	if (!(kind === 'framework' && error.status === 404)) {
		const posthog = getPostHogClient();
		if (posthog) {
			const status = kind === 'framework' || kind === 'validation' ? error.status : 500;
			const headerDistinctId = event.request.headers.get('x-posthog-distinct-id')?.trim();
			const sessionId = event.request.headers.get('x-posthog-session-id')?.trim();
			// Without a client-forwarded id, use a per-request personless id rather than a shared literal.
			posthog.captureException(error, {
				distinctId: headerDistinctId || crypto.randomUUID(),
				properties: {
					$session_id: sessionId || undefined,
					status,
					...(headerDistinctId ? {} : { $process_person_profile: false })
				}
			});
			posthog.logger.error('unhandled_server_error', {
				status,
				kind: kind ?? 'unknown',
				error_name: error instanceof Error ? error.name : 'unknown',
				route_id: event.route.id ?? 'unknown'
			});
			await posthog.flush().catch(() => {});
		}
	}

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
