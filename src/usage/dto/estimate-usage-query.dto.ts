import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EstimateUsageQueryDto {
  @ApiProperty({ example: 'আজকের দিনটি সুন্দর হোক।' })
  @IsString()
  @IsNotEmpty()
  text!: string;

  @ApiProperty({ example: 'maya3' })
  @IsString()
  @IsNotEmpty()
  modelId!: string;

  @ApiPropertyOptional({ example: 'voice-ayesha' })
  @IsOptional()
  @IsString()
  voiceId?: string;
}
