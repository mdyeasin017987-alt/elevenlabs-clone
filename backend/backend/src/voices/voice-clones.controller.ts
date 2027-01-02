
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Throttle } from '@nestjs/throttler';

import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { User } from '../db/schema.js';
import { VoiceClonesService } from './voice-clones.service.js';

class CreateVoiceCloneDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @IsString()
  @MaxLength(10)
  languageCode!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  transcript!: string;

  @IsString()
  consentConfirmed!: string;
}

class RenameVoiceCloneDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;
}

interface UploadedAudio {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

@ApiTags('Voice Clones')
@ApiBearerAuth()
@Controller('voices/clones')
export class VoiceClonesController {
  constructor(
    private readonly voiceClonesService: VoiceClonesService,
  ) {}

  @Post()
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  @UseInterceptors(
    FileInterceptor('audio', {
      storage: memoryStorage(),
      limits: {
        fileSize: 20 * 1024 * 1024,
        files: 1,
      },
      fileFilter: (_req, file, callback) => {
        const validMime = [
          'audio/wav',
          'audio/x-wav',
          'audio/wave',
          'application/octet-stream',
        ].includes(file.mimetype);

        const validExtension = /\.wav$/i.test(file.originalname);

        if (!validMime || !validExtension) {
          return callback(
            new BadRequestException('Only WAV audio files are accepted'),
            false,
          );
        }

        callback(null, true);
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: [
        'name',
        'languageCode',
        'transcript',
        'consentConfirmed',
        'audio',
      ],
      properties: {
        name: { type: 'string', example: 'My Bangla Voice' },
        languageCode: { type: 'string', example: 'bn-BD' },
        transcript: {
          type: 'string',
          example: 'আমার কণ্ঠের নমুনা রেকর্ডিং।',
        },
        consentConfirmed: { type: 'string', example: 'true' },
        audio: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Create a consent-based voice clone' })
  async create(
    @CurrentUser() user: User,
    @Body() dto: CreateVoiceCloneDto,
    @UploadedFile() file?: UploadedAudio,
  ) {
    if (!file) {
      throw new BadRequestException('WAV audio file is required');
    }

    if (dto.consentConfirmed !== 'true') {
      throw new BadRequestException(
        'Voice owner consent must be confirmed',
      );
    }

    return this.voiceClonesService.create(user.id, {
      name: dto.name,
      languageCode: dto.languageCode,
      transcript: dto.transcript,
      consentConfirmed: true,
      audio: file.buffer,
    });
  }

  @Get()
  @ApiOperation({ summary: 'List current user voice clones' })
  findAll(@CurrentUser() user: User) {
    return this.voiceClonesService.findAll(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one owned voice clone' })
  findOne(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.voiceClonesService.findOne(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename an owned voice clone' })
  rename(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RenameVoiceCloneDto,
  ) {
    return this.voiceClonesService.rename(user.id, id, dto.name);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an owned voice clone' })
  remove(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.voiceClonesService.remove(user.id, id);
  }
}
