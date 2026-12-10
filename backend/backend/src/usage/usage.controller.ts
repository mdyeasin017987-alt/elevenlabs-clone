import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { UsageService } from './usage.service.js';
import { UsageHistoryQueryDto } from './dto/usage-history-query.dto.js';
import { EstimateUsageQueryDto } from './dto/estimate-usage-query.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { User } from '../db/schema.js';

@ApiTags('Usage')
@ApiBearerAuth()
@SkipThrottle()
@Controller('usage')
export class UsageController {
  constructor(private usageService: UsageService) {}

  // GET /api/usage/me
  @Get('me')
  @ApiOperation({ summary: 'Credits used and remaining this month' })
  getSummary(@CurrentUser() user: User) {
    return this.usageService.getSummary(user.id);
  }

  // GET /api/usage/history
  @Get('history')
  @ApiOperation({ summary: 'Credit ledger (every charge, refund and grant)' })
  getHistory(@CurrentUser() user: User, @Query() query: UsageHistoryQueryDto) {
    return this.usageService.getHistory(user.id, query);
  }

  // GET /api/usage/estimate?text=&modelId=&voiceId=
  @Get('estimate')
  @ApiOperation({ summary: 'Estimate the credits a text would cost' })
  estimate(@CurrentUser() user: User, @Query() query: EstimateUsageQueryDto) {
    return this.usageService.estimate(user.id, query);
  }
}
