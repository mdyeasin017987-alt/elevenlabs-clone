import {
	authUserSchema,
	messageResponseSchema,
	userPreferencesSchema
} from '#lib/schemas/index.js';
import type { AuthUser, MessageResult } from '#lib/types/auth';
import type {
	DeleteAccountInput,
	UpdatePreferencesInput,
	UpdateProfileInput,
	UserPreferences
} from '#lib/types/user';
import type { CallContext } from './auth';
import { apiClient } from './client';
import type { Result } from './result';

export async function getMe(ctx?: CallContext): Promise<Result<AuthUser>> {
	return apiClient.request({
		method: 'GET',
		path: '/users/me',
		schema: authUserSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function updateMe(
	input: UpdateProfileInput,
	ctx?: CallContext
): Promise<Result<AuthUser>> {
	return apiClient.request({
		method: 'PATCH',
		path: '/users/me',
		body: input,
		schema: authUserSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getPreferences(ctx?: CallContext): Promise<Result<UserPreferences>> {
	return apiClient.request({
		method: 'GET',
		path: '/users/me/preferences',
		schema: userPreferencesSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function updatePreferences(
	input: UpdatePreferencesInput,
	ctx?: CallContext
): Promise<Result<UserPreferences>> {
	return apiClient.request({
		method: 'PATCH',
		path: '/users/me/preferences',
		body: input,
		schema: userPreferencesSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function deleteAccount(
	input: DeleteAccountInput,
	ctx?: CallContext
): Promise<Result<MessageResult>> {
	return apiClient.request({
		method: 'DELETE',
		path: '/users/me',
		body: input,
		schema: messageResponseSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}
