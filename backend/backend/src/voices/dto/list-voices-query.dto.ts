import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class ListVoicesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'warm' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ example: 'bn-BD', description: 'bn, en, bangla, english or an exact code' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ example: 'Female' })
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiPropertyOptional({ example: 'narration' })
  @IsOptional()
  @IsString()
  category?: string;
}
