import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class ListProjectsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'podcast' })
  @IsOptional()
  @IsString()
  q?: string;
}
