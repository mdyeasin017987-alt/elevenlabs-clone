import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { ModelsService } from './models.service.js';

@ApiTags('Models')
@ApiBearerAuth()
@SkipThrottle()
@Controller('models')
export class ModelsController {
  constructor(private modelsService: ModelsService) {}

  // GET /api/models
  @Get()
  @ApiOperation({ summary: 'List available text-to-speech models' })
  findAll() {
    return this.modelsService.findAll();
  }

  // GET /api/models/:id
  @Get(':id')
  @ApiOperation({ summary: 'Get one text-to-speech model' })
  findOne(@Param('id') id: string) {
    return this.modelsService.findOne(id);
  }
}
