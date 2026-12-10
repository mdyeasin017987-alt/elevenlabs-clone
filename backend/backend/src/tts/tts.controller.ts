import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { TtsService } from './tts.service.js';
import { CreateTtsGenerationDto } from './dto/create-tts-generation.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { User } from '../db/schema.js';

@ApiTags('TTS')
@ApiBearerAuth()
@Controller('tts/generations')
export class TtsController {
  constructor(private ttsService: TtsService) {}

  // POST /api/tts/generations
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @Post()
  @ApiOperation({ summary: 'Turn text into speech' })
  create(@CurrentUser() user: User, @Body() dto: CreateTtsGenerationDto) {
    return this.ttsService.create(user, dto);
  }

  // GET /api/tts/generations/:id
  @SkipThrottle()
  @Get(':id')
  @ApiOperation({ summary: 'Get one generation (status, audio, usage)' })
  findOne(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ttsService.findOne(user.id, id);
  }

  // GET /api/tts/generations/:id/audio
  @SkipThrottle()
  @Get(':id/audio')
  @ApiOperation({ summary: 'Get the audio details (url, duration, size)' })
  getAudio(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ttsService.getAudio(user.id, id);
  }

  // GET /api/tts/generations/:id/file  (the url inside `audio.url`)
  @SkipThrottle()
  @Get(':id/file')
  @ApiOperation({ summary: 'Download the generated audio file' })
  async getFile(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const file = await this.ttsService.openAudioFile(user.id, id);

    return new StreamableFile(file.stream, {
      type: file.mimeType,
      length: file.size,
      disposition: `inline; filename="${file.filename}"`,
    });
  }

  // POST /api/tts/generations/:id/cancel
  @SkipThrottle()
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a generation that is still running' })
  cancel(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.ttsService.cancel(user.id, id);
  }
}
