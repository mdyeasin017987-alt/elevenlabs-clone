import posthog from 'posthog-js';
import {
	authSessionSchema,
	authUserSchema,
	messageResponseSchema
} from '#lib/schemas/index.js';
import { clearAccessToken, setAccessToken, withRefreshLock } from './token';
import type {
	AuthSessionResult,
	AuthUser,
	ForgotPasswordInput,
	LoginInput,
	MessageResult,
	RegisterInput,
	ResendVerificationInput,
	ResetPasswordInput,
	VerifyEmailInput
} from '#lib/types/auth';
import { apiClient } from './client';
import type { Result } from './result';

export interface CallContext {
	readonly signal?: AbortSignal;
	readonly fetchImpl?: typeof fetch;
	readonly mockSessionHint?: boolean;
	readonly timeoutMs?: number;
}

// Tie browser analytics (events, errors, replays) to the signed-in user's stable id.
// The id is the app's user id; email and name go on the person, never on events.
function identifyUser(user: AuthUser | null | undefined): void {
	if (typeof window === 'undefined' || !posthog.__loaded || !user?.id) return;
	if (posthog.get_distinct_id() === user.id) return;
	// Switching directly between accounts: start from a clean identity.
	if (posthog.get_property('$user_state') === 'identified') posthog.reset();
	posthog.identify(user.id, {
		email: user.email,
		name: user.fullName,
		...(user.role ? { role: user.role } : {})
	});
}

function trackEvent(event: string, properties?: Record<string, unknown>): void {
	if (typeof window === 'undefined' || !posthog.__loaded) return;
	posthog.capture(event, properties);
}

function resetIdentity(): void {
	if (typeof window === 'undefined' || !posthog.__loaded) return;
	posthog.reset();
}

export async function login(
	input: LoginInput,
	ctx?: CallContext
): Promise<Result<AuthSessionResult>> {
	const result = await apiClient.request({
		method: 'POST',
		path: '/auth/login',
		body: input,
		schema: authSessionSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
		if (result.ok && result.data.accessToken) {
		setAccessToken(result.data.accessToken);
	    }
	if (result.ok) {
		identifyUser(result.data.user);
		if (result.data.user) trackEvent('user_signed_in', { method: 'password' });
	}
	return result;
}

export async function register(
	input: RegisterInput,
	ctx?: CallContext
): Promise<Result<AuthSessionResult>> {
	const result = await apiClient.request({
		method: 'POST',
		path: '/auth/register',
		body: input,
		schema: authSessionSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
	if (result.ok) {
		identifyUser(result.data.user);
		trackEvent('user_signed_up', { email_verification_required: !result.data.user });
	}
	return result;
}

export async function logout(ctx?: CallContext): Promise<Result<MessageResult>> {
	const result = await apiClient.request({
		method: 'POST',
		path: '/auth/logout',
		schema: messageResponseSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
	if (typeof window !== 'undefined') clearAccessToken();
	if (result.ok) {
		// Capture while the user is still identified, then start a fresh anonymous identity.
		trackEvent('user_signed_out');
		resetIdentity();
	}
	return result;
}

export async function refreshSession(ctx?: CallContext): Promise<Result<AuthSessionResult>> {
	const result = await withRefreshLock(() => apiClient.request({
		method: 'POST',
		path: '/auth/refresh',
		schema: authSessionSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	}));
	if (result.ok && result.data.accessToken) {
		setAccessToken(result.data.accessToken);
	}
	// Restores identity on page refresh, email verification and OAuth callbacks.
	if (result.ok) identifyUser(result.data.user);
	return result;
}

export async function getCurrentSession(ctx?: CallContext): Promise<Result<AuthSessionResult>> {
	const result = await apiClient.request({
		method: 'GET',
		path: '/auth/me',
		schema: authSessionSchema,
		skipAuthHandler: true,
		retries: 0,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});

	if (!result.ok && result.error.category === 'UNAUTHORIZED') {
		if (typeof window !== 'undefined') clearAccessToken();
		
		return { ok: true, data: { user: null } };
	}

	return result;
}

export async function forgotPassword(
	input: ForgotPasswordInput,
	ctx?: CallContext
): Promise<Result<MessageResult>> {
	return apiClient.request({
		method: 'POST',
		path: '/auth/forgot-password',
		body: input,
		schema: messageResponseSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl
	});
}

export async function resetPassword(
	input: ResetPasswordInput,
	ctx?: CallContext
): Promise<Result<MessageResult>> {
	return apiClient.request({
		method: 'POST',
		path: '/auth/reset-password',
		body: input,
		schema: messageResponseSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl
	});
}

export async function verifyEmail(
	input: VerifyEmailInput,
	ctx?: CallContext
): Promise<Result<MessageResult>> {
	return apiClient.request({
		method: 'POST',
		path: '/auth/verify-email',
		body: input,
		schema: messageResponseSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl
	});
}

export async function resendVerification(
	input: ResendVerificationInput = {},
	ctx?: CallContext
): Promise<Result<MessageResult>> {
	return apiClient.request({
		method: 'POST',
		path: '/auth/resend-verification',
		body: input,
		schema: messageResponseSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl
	});
}

export type { AuthUser };
