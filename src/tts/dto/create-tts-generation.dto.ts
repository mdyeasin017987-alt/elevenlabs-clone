import {
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTtsGenerationDto {
  @ApiProperty({ example: 'আসসালামু আলাইকুম। এটি একটি পরীক্ষা।' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000) // hard ceiling; the model's own limit is checked in the service
  text!: string;

  @ApiProperty({ example: 'voice-ayesha' })
  @IsString()
  @IsNotEmpty()
  voiceId!: string;

  @ApiProperty({ example: 'maya3' })
  @IsString()
  @IsNotEmpty()
  modelId!: string;

  @ApiProperty({ example: 'bn-BD' })
  @IsString()
  @IsNotEmpty()
  languageCode!: string;

  @ApiProperty({ example: 'wav', enum: ['mp3', 'wav', 'ogg', 'pcm'] })
  @IsIn(['mp3', 'wav', 'ogg', 'pcm'])
  outputFormat!: 'mp3' | 'wav' | 'ogg' | 'pcm';

  @ApiPropertyOptional({
    description: 'speed, pitch, stability, similarity, style, speakerBoost',
  })
  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Attach the audio to a project' })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ example: 'Intro line' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional({
    description:
      'Sending the same key twice returns the first result instead of generating (and charging) again',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  idempotencyKey?: string;
}
