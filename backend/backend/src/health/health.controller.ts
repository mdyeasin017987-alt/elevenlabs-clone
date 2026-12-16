import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';

import {
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { Public } from '../common/decorators/public.decorator.js';
import { DatabaseService } from '../database/database.service.js';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Application liveness check',
  })
  live() {
    return {
      status: 'ok',
      service: 'dohnilabs-api',
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('ready')
  @ApiOperation({
    summary: 'Application readiness check',
  })
  async ready() {
    try {
      await this.database.checkConnection();

      return {
        status: 'ready',
        dependencies: {
          database: 'connected',
        },
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'not_ready',
        dependencies: {
          database: 'unavailable',
        },
      });
    }
  }
}
