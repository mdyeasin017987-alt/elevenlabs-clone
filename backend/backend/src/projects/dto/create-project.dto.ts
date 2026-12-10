import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const PROJECT_TONES = ['tone-1', 'tone-2', 'tone-3', 'tone-4'] as const;

export class CreateProjectDto {
  @ApiProperty({ example: 'Podcast Intro Series' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @ApiPropertyOptional({ example: 'Intro stingers and sponsor reads' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ example: 'voice-ayesha' })
  @IsOptional()
  @IsString()
  defaultVoiceId?: string;

  @ApiPropertyOptional({ example: 'bn-BD' })
  @IsOptional()
  @IsString()
  defaultLanguageCode?: string;

  @ApiPropertyOptional({ enum: PROJECT_TONES })
  @IsOptional()
  @IsIn(PROJECT_TONES)
  tone?: (typeof PROJECT_TONES)[number];
}
