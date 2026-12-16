import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service.js';
import { tasks } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';

import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';

@Injectable()
export class TasksService {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  async findAllForUser(userId: string) {
    return this.database.db.query.tasks.findMany({
      where: eq(tasks.userId, userId),
    });
  }

  async create(userId: string, dto: CreateTaskDto) {
    const [task] = await this.database.db
      .insert(tasks)
      .values({
        title: dto.title,
        description: dto.description,
        userId,
      })
      .returning();

    return task;
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateTaskDto,
  ) {
    const [updated] = await this.database.db
      .update(tasks)
      .set({
        ...(dto.title !== undefined && {
          title: dto.title,
        }),
        ...(dto.description !== undefined && {
          description: dto.description,
        }),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(tasks.id, id),
          eq(tasks.userId, userId),
        ),
      )
      .returning();

    if (!updated) {
      throw new NotFoundException('Task not found');
    }

    return updated;
  }

  async delete(id: string, userId: string) {
    const [deleted] = await this.database.db
      .delete(tasks)
      .where(
        and(
          eq(tasks.id, id),
          eq(tasks.userId, userId),
        ),
      )
      .returning();

    if (!deleted) {
      throw new NotFoundException('Task not found');
    }

    return {
      message: 'Task deleted successfully',
    };
  }
}
