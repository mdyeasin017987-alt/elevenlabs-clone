import * as Sentry from '@sentry/sveltekit';
import { PUBLIC_SENTRY_DSN, PUBLIC_APP_ENV, PUBLIC_SENTRY_RELEASE } from '$app/env/public';

Sentry.init({
	dsn: PUBLIC_SENTRY_DSN || undefined,
	environment: PUBLIC_APP_ENV,
	release: PUBLIC_SENTRY_RELEASE || undefined,
	tracesSampleRate: PUBLIC_APP_ENV === 'production' ? 0.1 : 1,
	replaysSessionSampleRate: 0.1,
	replaysOnErrorSampleRate: 1,
	integrations: [Sentry.replayIntegration()]
});

export const handleError = Sentry.handleErrorWithSentry();
