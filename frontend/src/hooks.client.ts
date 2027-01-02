import * as Sentry from '@sentry/sveltekit';
import posthog from 'posthog-js';
import { dev } from '$app/env';
import {
	PUBLIC_SENTRY_DSN,
	PUBLIC_APP_ENV,
	PUBLIC_SENTRY_RELEASE,
	PUBLIC_POSTHOG_PROJECT_TOKEN,
	PUBLIC_POSTHOG_HOST
} from '$app/env/public';

Sentry.init({
	dsn: PUBLIC_SENTRY_DSN || undefined,
	environment: PUBLIC_APP_ENV,
	release: PUBLIC_SENTRY_RELEASE || undefined,
	tracesSampleRate: PUBLIC_APP_ENV === 'production' ? 0.1 : 1,
	replaysSessionSampleRate: 0.1,
	replaysOnErrorSampleRate: 1,
	integrations: [Sentry.replayIntegration()]
});

// Initialize PostHog once when the app starts in the browser.
export function init() {
	const token = PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
	// Leave the client uninitialized when the token is missing instead of passing an empty key.
	if (!token) {
		if (dev) {
			console.error(
				'PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once PUBLIC_POSTHOG_PROJECT_TOKEN is configured'
			);
		}
		return;
	}

	const host = PUBLIC_POSTHOG_HOST?.trim();
	posthog.init(token, {
		...(host ? { api_host: host } : {}),
		ui_host: host?.includes('eu.') ? 'https://eu.posthog.com' : 'https://us.posthog.com',
		defaults: '2026-08-30',
		capture_exceptions: true
	});
}

// Report errors SvelteKit catches in the browser to PostHog, then hand off to Sentry.
export const handleError = Sentry.handleErrorWithSentry(({ error }) => {
	if (PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()) {
		posthog.captureException(error);
	}
});
