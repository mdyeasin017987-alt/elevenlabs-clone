import {
  Body,
  Controller,
  Get,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { BillingService } from './billing.service.js';

class CheckoutSessionDto {
  @IsString()
  @MinLength(1)
  planId!: string;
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
  getSubscription() {
    return this.billing.getSubscription();
  }

  @Get('invoices')
  @ApiOperation({ summary: 'List billing invoices' })
  listInvoices() {
    return this.billing.listInvoices();
  }

  @Post('checkout-session')
  @ApiOperation({ summary: 'Create paid checkout session (requires payment provider)' })
  createCheckout(@Body() dto: CheckoutSessionDto) {
    return this.billing.createCheckoutSession();
  }

  @Post('portal-session')
  @ApiOperation({ summary: 'Create billing portal session (requires payment provider)' })
  createPortal() {
    return this.billing.createPortalSession();
  }
}
