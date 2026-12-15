import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator.js';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  @ApiOperation({ summary: 'Application liveness check' })
  live() {
    return { status: 'ok', service: 'dohnilabs-api', timestamp: new Date().toISOString() };
  }

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Application readiness check' })
  ready() {
    // Database readiness is verified by the deployment health check separately.
    return { status: 'ready', service: 'dohnilabs-api', timestamp: new Date().toISOString() };
  }
}
