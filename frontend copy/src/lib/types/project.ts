import type { PaginationQuery } from './api';

export type ProjectTone = 'tone-1' | 'tone-2' | 'tone-3' | 'tone-4';

export interface Project {
	readonly id: string;
	readonly title: string;
	readonly description: string;
	readonly defaultVoiceId?: string;
	readonly defaultVoiceName?: string;
	readonly defaultLanguageCode?: string;
	readonly tone: ProjectTone;
	readonly generationCount: number;
	readonly totalDurationSeconds: number;
	readonly createdAt: string;
	readonly updatedAt: string;
}

export interface CreateProjectInput {
	readonly title: string;
	readonly description?: string;
	readonly defaultVoiceId?: string;
	readonly defaultLanguageCode?: string;
	readonly tone?: ProjectTone;
}

export interface UpdateProjectInput {
	readonly title?: string;
	readonly description?: string;
	readonly defaultVoiceId?: string;
	readonly defaultLanguageCode?: string;
	readonly tone?: ProjectTone;
}

export interface ProjectListQuery extends PaginationQuery {
	readonly q?: string;
}
