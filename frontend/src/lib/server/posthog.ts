import { PostHog } from 'posthog-node';
import { dev } from '$app/env';
import { PUBLIC_APP_ENV, PUBLIC_POSTHOG_PROJECT_TOKEN, PUBLIC_POSTHOG_HOST } from '$app/env/public';

let posthogClient: PostHog | null = null;
let warnedMissingToken = false;

// Server-side PostHog singleton. Requests are short-lived, so send each event immediately.
export function getPostHogClient(): PostHog | null {
	const token = PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
	if (!token) {
		if (!dev) return null;
		if (!warnedMissingToken) {
			warnedMissingToken = true;
			console.warn(
				'PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once PUBLIC_POSTHOG_PROJECT_TOKEN is configured'
			);
		}
		return null;
	}

	if (!posthogClient) {
		const host = PUBLIC_POSTHOG_HOST?.trim();
		posthogClient = new PostHog(token, {
			...(host ? { host } : {}),
			flushAt: 1,
			flushInterval: 0,
			requestTimeout: 2000,
			fetchRetryCount: 0,
			enableExceptionAutocapture: true,
			// Native PostHog Logs: only lines sent via `posthog.logger` are exported, not console output.
			logs: { serviceName: 'vocalis-frontend', environment: PUBLIC_APP_ENV }
		});
	}
	return posthogClient;
}
