import {
	authSessionSchema,
	authUserSchema,
	messageResponseSchema
} from '#lib/schemas/index.js';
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
	if (result.ok && result.data.accessToken && typeof window !== 'undefined') {
		sessionStorage.setItem('vocalis_access_token', result.data.accessToken);
	}
	return result;
}

export async function register(
	input: RegisterInput,
	ctx?: CallContext
): Promise<Result<AuthSessionResult>> {
	return apiClient.request({
		method: 'POST',
		path: '/auth/register',
		body: input,
		schema: authSessionSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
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
	if (typeof window !== 'undefined') sessionStorage.removeItem('vocalis_access_token');
	return result;
}

export async function refreshSession(ctx?: CallContext): Promise<Result<AuthSessionResult>> {
	const result = await apiClient.request({
		method: 'POST',
		path: '/auth/refresh',
		schema: authSessionSchema,
		skipAuthHandler: true,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
	if (result.ok && result.data.accessToken && typeof window !== 'undefined') {
		sessionStorage.setItem('vocalis_access_token', result.data.accessToken);
	}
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
		if (typeof window !== 'undefined') sessionStorage.removeItem('vocalis_access_token');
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
		method: 'GET',
		path: '/auth/verify-email',
		query: { token: input.token },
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
