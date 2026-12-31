let accessToken: string | null = null;

export function getAccessToken(): string | null {
	return accessToken;
}

export function setAccessToken(token: string): void {
	if (typeof window === 'undefined') return;
	accessToken = token;
}

export function clearAccessToken(): void {
	accessToken = null;
}

/** Lets only one tab refresh at a time, so a rotated refresh cookie is not reused. */
export function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
	if (typeof navigator === 'undefined' || !navigator.locks) return task();
	return navigator.locks.request('auth-refresh', task) as Promise<T>;
}
