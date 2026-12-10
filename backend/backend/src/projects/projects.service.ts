import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import { projects, ttsGenerations } from '../db/schema.js';
import type { NewProject, Project } from '../db/schema.js';
import {
  escapeLike,
  resolvePagination,
  toPaginated,
} from '../common/utils/pagination.js';
import { VoicesService } from '../voices/voices.service.js';
import { HistoryService } from '../history/history.service.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import type { CreateProjectDto } from './dto/create-project.dto.js';
import type { UpdateProjectDto } from './dto/update-project.dto.js';
import type { ListProjectsQueryDto } from './dto/list-projects-query.dto.js';

interface ProjectStats {
  generationCount: number;
  totalDurationSeconds: number;
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly database: DatabaseService,
    private voicesService: VoicesService,
    private historyService: HistoryService,
  ) {}

  async list(userId: string, query: ListProjectsQueryDto) {
    const { page, limit, offset } = resolvePagination(query.page, query.limit);

    const search = query.q?.trim();
    const pattern = search ? `%${escapeLike(search)}%` : undefined;

    const where = and(
      eq(projects.userId, userId),
      pattern
        ? or(ilike(projects.title, pattern), ilike(projects.description, pattern))
        : undefined,
    );

    const orderBy =
      query.sort === 'title_asc'
        ? asc(projects.title)
        : query.sort === 'updated_asc'
          ? asc(projects.updatedAt)
          : desc(projects.updatedAt); // default: updated_desc

    const [{ total }] = await this.database.db
      .select({ total: count() })
      .from(projects)
      .where(where);

    const rows = await this.database.db
      .select()
      .from(projects)
      .where(where)
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    const stats = await this.loadStats(rows.map((row) => row.id));

    return toPaginated(
      rows.map((row) => this.toResponse(row, stats.get(row.id))),
      total,
      page,
      limit,
    );
  }

  async create(userId: string, dto: CreateProjectDto) {
    if (dto.defaultVoiceId) this.voicesService.findEntry(dto.defaultVoiceId);

    const [project] = await this.database.db
      .insert(projects)
      .values({
        userId,
        title: dto.title.trim(),
        description: dto.description?.trim() ?? '',
        defaultVoiceId: dto.defaultVoiceId ?? null,
        defaultLanguageCode: dto.defaultLanguageCode ?? null,
        tone: dto.tone ?? 'tone-1',
      })
      .returning();

    return this.toResponse(project);
  }

  async findOne(userId: string, id: string) {
    const project = await this.findOwned(userId, id);
    const stats = await this.loadStats([project.id]);

    return this.toResponse(project, stats.get(project.id));
  }

  async update(userId: string, id: string, dto: UpdateProjectDto) {
    await this.findOwned(userId, id);

    if (dto.defaultVoiceId) this.voicesService.findEntry(dto.defaultVoiceId);

    // Only touch the fields that were actually sent.
    const changes: Partial<NewProject> = {};
    if (dto.title !== undefined) changes.title = dto.title.trim();
    if (dto.description !== undefined) changes.description = dto.description.trim();
    if (dto.defaultVoiceId !== undefined) changes.defaultVoiceId = dto.defaultVoiceId;
    if (dto.defaultLanguageCode !== undefined) {
      changes.defaultLanguageCode = dto.defaultLanguageCode;
    }
    if (dto.tone !== undefined) changes.tone = dto.tone;

    const [updated] = await this.database.db
      .update(projects)
      .set({ ...changes, updatedAt: new Date() })
      .where(and(eq(projects.id, id), eq(projects.userId, userId)))
      .returning();

    const stats = await this.loadStats([id]);

    return this.toResponse(updated, stats.get(id));
  }

  async remove(userId: string, id: string) {
    await this.findOwned(userId, id);

    // Its generations are kept (project_id becomes null), only the project goes.
    await this.database.db
      .delete(projects)
      .where(and(eq(projects.id, id), eq(projects.userId, userId)));

    return { message: 'Project deleted successfully' };
  }

  async listGenerations(userId: string, id: string, query: PaginationQueryDto) {
    await this.findOwned(userId, id);

    return this.historyService.list(userId, { ...query, projectId: id });
  }

  // -------------------------------------------------------------------------

  private async findOwned(userId: string, id: string) {
    const project = await this.database.db.query.projects.findFirst({
      where: and(eq(projects.id, id), eq(projects.userId, userId)),
    });

    if (!project) throw new NotFoundException('Project not found');

    return project;
  }

  /** Completed generation count + total audio length per project. */
  private async loadStats(projectIds: string[]) {
    const stats = new Map<string, ProjectStats>();

    if (projectIds.length === 0) return stats;

    const rows = await this.database.db
      .select({
        projectId: ttsGenerations.projectId,
        generationCount: count(),
        totalDuration: sql<string>`coalesce(sum(${ttsGenerations.durationSeconds}), 0)`,
      })
      .from(ttsGenerations)
      .where(
        and(
          inArray(ttsGenerations.projectId, projectIds),
          eq(ttsGenerations.status, 'completed'),
        ),
      )
      .groupBy(ttsGenerations.projectId);

    for (const row of rows) {
      if (!row.projectId) continue;

      stats.set(row.projectId, {
        generationCount: row.generationCount,
        totalDurationSeconds: Math.round(Number(row.totalDuration)),
      });
    }

    return stats;
  }

  private toResponse(project: Project, stats?: ProjectStats) {
    return {
      id: project.id,
      title: project.title,
      description: project.description,
      defaultVoiceId: project.defaultVoiceId ?? undefined,
      defaultVoiceName: this.voiceNameOf(project.defaultVoiceId),
      defaultLanguageCode: project.defaultLanguageCode ?? undefined,
      tone: project.tone,
      generationCount: stats?.generationCount ?? 0,
      totalDurationSeconds: stats?.totalDurationSeconds ?? 0,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    };
  }

  private voiceNameOf(voiceId: string | null): string | undefined {
    if (!voiceId) return undefined;

    try {
      return this.voicesService.findEntry(voiceId).name;
    } catch {
      return undefined; // voice removed from the catalogue
    }
  }
}
