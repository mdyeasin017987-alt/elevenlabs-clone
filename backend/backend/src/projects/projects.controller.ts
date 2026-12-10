import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { ProjectsService } from './projects.service.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { ListProjectsQueryDto } from './dto/list-projects-query.dto.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { User } from '../db/schema.js';

@ApiTags('Projects')
@ApiBearerAuth()
@SkipThrottle()
@Controller('projects')
export class ProjectsController {
  constructor(private projectsService: ProjectsService) {}

  // GET /api/projects?q=&page=&limit=&sort=
  @Get()
  @ApiOperation({ summary: 'List my projects' })
  list(@CurrentUser() user: User, @Query() query: ListProjectsQueryDto) {
    return this.projectsService.list(user.id, query);
  }

  // POST /api/projects
  @Post()
  @ApiOperation({ summary: 'Create a project' })
  create(@CurrentUser() user: User, @Body() dto: CreateProjectDto) {
    return this.projectsService.create(user.id, dto);
  }

  // GET /api/projects/:id
  @Get(':id')
  @ApiOperation({ summary: 'Get one project' })
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.findOne(user.id, id);
  }

  // PATCH /api/projects/:id
  @Patch(':id')
  @ApiOperation({ summary: 'Update a project' })
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(user.id, id, dto);
  }

  // DELETE /api/projects/:id
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a project (its audio is kept)' })
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.remove(user.id, id);
  }

  // GET /api/projects/:id/generations
  @Get(':id/generations')
  @ApiOperation({ summary: 'List the audio generated inside a project' })
  listGenerations(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.projectsService.listGenerations(user.id, id, query);
  }
}
