import { IsIn, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export const USAGE_LEDGER_TYPES = [
  'tts_generation',
  'refund',
  'grant',
  'adjustment',
] as const;

export class UsageHistoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: USAGE_LEDGER_TYPES })
  @IsOptional()
  @IsIn(USAGE_LEDGER_TYPES)
  type?: (typeof USAGE_LEDGER_TYPES)[number];
}
