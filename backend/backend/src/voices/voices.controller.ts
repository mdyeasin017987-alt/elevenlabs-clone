import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { VoicesService } from './voices.service.js';
import { ListVoicesQueryDto } from './dto/list-voices-query.dto.js';

@ApiTags('Voices')
@ApiBearerAuth()
@SkipThrottle()
@Controller('voices')
export class VoicesController {
  constructor(private voicesService: VoicesService) {}

  // GET /api/voices?q=&language=&gender=&category=&page=&limit=&sort=
  @Get()
  @ApiOperation({ summary: 'Browse the voice library' })
  findAll(@Query() query: ListVoicesQueryDto) {
    return this.voicesService.findAll(query);
  }

  // GET /api/voices/categories  (must stay above ":id")
  @Get('categories')
  @ApiOperation({ summary: 'List voice categories with counts' })
  findCategories() {
    return this.voicesService.findCategories();
  }

  // GET /api/voices/:id
  @Get(':id')
  @ApiOperation({ summary: 'Get one voice' })
  findOne(@Param('id') id: string) {
    return this.voicesService.findOne(id);
  }

  // GET /api/voices/:id/preview
  @Get(':id/preview')
  @ApiOperation({ summary: 'Get the sample text used to preview a voice' })
  getPreview(@Param('id') id: string) {
    return this.voicesService.getPreview(id);
  }
}
