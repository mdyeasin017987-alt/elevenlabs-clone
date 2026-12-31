const DEFAULT_FALLBACK = '/home';
const AUTH_PATHS = new Set(['/sign-in', '/sign-up', '/forgot-password', '/reset-password', '/verify-email']);

/**
 * Sanitizes post-auth return URLs to prevent open redirects and auth redirect loops.
 * Only same-origin relative paths starting with a single `/` are permitted.
 */
export function sanitizeRedirectTo(
	raw: string | null | undefined,
	fallback: string = DEFAULT_FALLBACK
): string {
	if (!raw) return fallback;
	const trimmed = raw.trim();
	if (!trimmed.startsWith('/')) return fallback;
	if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback;
	if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) return fallback;

	try {
		const parsed = new URL(trimmed, 'https://dohnilabs.local');
		if (parsed.origin !== 'https://dohnilabs.local') return fallback;
		if (AUTH_PATHS.has(parsed.pathname)) return fallback;
		return `${parsed.pathname}${parsed.search}${parsed.hash}`;
	} catch {
		return fallback;
	}
}

export function buildLoginRedirectUrl(pathname: string, search = '', reason?: 'expired'): string {
	const current = `${pathname}${search}`;
	const safeTarget = sanitizeRedirectTo(current, '/home');
	const params = new URLSearchParams();
	if (safeTarget && safeTarget !== '/home') {
		params.set('redirectTo', safeTarget);
	}
	if (reason) {
		params.set('reason', reason);
	}
	const qs = params.toString();
	return qs ? `/sign-in?${qs}` : '/sign-in';
}
