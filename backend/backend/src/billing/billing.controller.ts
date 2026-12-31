import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import type { User } from '../db/schema.js';
import { BillingService } from './billing.service.js';

class CheckoutSessionDto {
  @IsString()
  @MinLength(1)
  planId!: string;
}

class VerifyPaymentDto {
  @IsString()
  @MinLength(1)
  order_id!: string;
}

@ApiTags('Billing')
@ApiBearerAuth()
@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get('plans')
  @ApiOperation({ summary: 'List subscription plans' })
  listPlans() {
    return this.billing.listPlans();
  }

  @Get('subscription')
  @ApiOperation({ summary: 'Get current subscription' })
  getSubscription(@CurrentUser() user: User) {
    return this.billing.getSubscription(user.id);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'List billing invoices' })
  listInvoices() {
    return this.billing.listInvoices();
  }

  @Post('checkout-session')
  @ApiOperation({
    summary: 'Create paid checkout session (requires payment provider)',
  })
  createCheckout(@CurrentUser() user: User, @Body() dto: CheckoutSessionDto) {
    return this.billing.createCheckoutSession(user, dto.planId);
  }

  @Get('payment/verify')
  @ApiOperation({ summary: 'Verify a payment with XelPay' })
  verifyPayment(@CurrentUser() user: User, @Query() query: VerifyPaymentDto) {
    return this.billing.verifyPayment(query.order_id, user.id);
  }

  @Public()
  @Post('xelpay/webhook')
  @HttpCode(200)
  @ApiOperation({ summary: 'Receive and verify XelPay payment events' })
  handleXelPayWebhook(@Req() req: RawBodyRequest<Request>) {
    const signature = req.headers['x-xelpay-signature'];
    return this.billing.handleWebhook(
      req.rawBody,
      typeof signature === 'string' ? signature : undefined,
    );
  }

  @Post('portal-session')
  @ApiOperation({
    summary: 'Create billing portal session (requires payment provider)',
  })
  createPortal() {
    return this.billing.createPortalSession();
  }
}
