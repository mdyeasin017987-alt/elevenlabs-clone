import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { HistoryService } from './history.service.js';
import { ListHistoryQueryDto } from './dto/list-history-query.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { User } from '../db/schema.js';

@ApiTags('History')
@ApiBearerAuth()
@SkipThrottle()
@Controller('history')
export class HistoryController {
  constructor(private historyService: HistoryService) {}

  // GET /api/history?q=&voiceId=&projectId=&status=&from=&to=&page=&limit=&sort=
  @Get()
  @ApiOperation({ summary: 'List my generated audio' })
  list(@CurrentUser() user: User, @Query() query: ListHistoryQueryDto) {
    return this.historyService.list(user.id, query);
  }

  // GET /api/history/:id
  @Get(':id')
  @ApiOperation({ summary: 'Get one history item' })
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.historyService.findOne(user.id, id);
  }

  // DELETE /api/history/:id
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a history item and its audio file' })
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.historyService.remove(user.id, id);
  }
}
