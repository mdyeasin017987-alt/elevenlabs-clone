import {
	historyItemSchema,
	messageResponseSchema,
	projectSchema
} from '#lib/schemas/index.js';
import type { PaginatedResult } from '#lib/types/api';
import type { MessageResult } from '#lib/types/auth';
import type { HistoryItem } from '#lib/types/history';
import type {
	CreateProjectInput,
	Project,
	ProjectListQuery,
	UpdateProjectInput
} from '#lib/types/project';
import type { CallContext } from './auth';
import { apiClient } from './client';
import type { Result } from './result';

export async function listProjects(
	query: ProjectListQuery = {},
	ctx?: CallContext
): Promise<Result<PaginatedResult<Project>>> {
	return apiClient.requestPaginated({
		method: 'GET',
		path: '/projects',
		query: {
			q: query.q,
			page: query.page,
			limit: query.limit,
			sort: query.sort
		},
		itemSchema: projectSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function createProject(
	input: CreateProjectInput,
	ctx?: CallContext
): Promise<Result<Project>> {
	return apiClient.request({
		method: 'POST',
		path: '/projects',
		body: input,
		schema: projectSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getProject(
	projectId: string,
	ctx?: CallContext
): Promise<Result<Project>> {
	return apiClient.request({
		method: 'GET',
		path: `/projects/${encodeURIComponent(projectId)}`,
		schema: projectSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function updateProject(
	projectId: string,
	input: UpdateProjectInput,
	ctx?: CallContext
): Promise<Result<Project>> {
	return apiClient.request({
		method: 'PATCH',
		path: `/projects/${encodeURIComponent(projectId)}`,
		body: input,
		schema: projectSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function deleteProject(
	projectId: string,
	ctx?: CallContext
): Promise<Result<MessageResult>> {
	return apiClient.request({
		method: 'DELETE',
		path: `/projects/${encodeURIComponent(projectId)}`,
		schema: messageResponseSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function listProjectGenerations(
	projectId: string,
	query: { page?: number; limit?: number } = {},
	ctx?: CallContext
): Promise<Result<PaginatedResult<HistoryItem>>> {
	return apiClient.requestPaginated({
		method: 'GET',
		path: `/projects/${encodeURIComponent(projectId)}/generations`,
		query: {
			page: query.page,
			limit: query.limit
		},
		itemSchema: historyItemSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}
