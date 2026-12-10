import { getApiConfig } from '#lib/api/config';
import type { Handle, HandleServerError } from '@sveltejs/kit';

// Validate environment config on server module load so production+mock fails immediately.
getApiConfig();

export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('X-Frame-Options', 'SAMEORIGIN');
	return response;
};

export const handleError: HandleServerError = ({ error, status }) => {
	if (status === 404) {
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
};
