import { IsDateString, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export const HISTORY_STATUS_FILTERS = [
  'all',
  'queued',
  'processing',
  'completed',
  'failed',
  'cancelled',
] as const;

export class ListHistoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'welcome' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ example: 'voice-ayesha' })
  @IsOptional()
  @IsString()
  voiceId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ enum: HISTORY_STATUS_FILTERS })
  @IsOptional()
  @IsIn(HISTORY_STATUS_FILTERS)
  status?: (typeof HISTORY_STATUS_FILTERS)[number];

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59Z' })
  @IsOptional()
  @IsDateString()
  to?: string;
}
