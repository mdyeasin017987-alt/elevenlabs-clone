import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { User } from '../db/schema.js';
import {
  PAYMENT_PLAN_IDS,
  type PaymentReviewStatus,
} from '../billing/plan-catalog.js';
import { PaymentsService } from './payments.service.js';

const paymentMethods = ['bKash', 'Nagad', 'Rocket', 'Upay', 'Binance'] as const;

class CreatePaymentTransactionDto {
  @IsIn(PAYMENT_PLAN_IDS)
  planId!: (typeof PAYMENT_PLAN_IDS)[number];

  @IsIn(paymentMethods)
  method!: (typeof paymentMethods)[number];

  @IsString()
  @Matches(/^[A-Za-z0-9_-]{4,128}$/)
  trxId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  senderInfo?: string | null;
}

class TransactionStatusQueryDto {
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{4,128}$/)
  trx_id!: string;
}

class ReviewPaymentTransactionDto {
  @IsIn(['VERIFIED', 'REJECTED'])
  status!: PaymentReviewStatus;
}

@ApiTags('Payments')
@Controller('payments/transactions')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a payment transaction for review' })
  create(@CurrentUser() user: User, @Body() dto: CreatePaymentTransactionDto) {
    return this.payments.create(user, dto);
  }

  @Get('pending')
  @ApiBearerAuth()
  @Roles('admin')
  @ApiOperation({ summary: 'List payment transactions awaiting admin review' })
  listPending() {
    return this.payments.listPending();
  }

  @Patch(':trxId/review')
  @ApiBearerAuth()
  @Roles('admin')
  @ApiOperation({
    summary: 'Approve or reject a submitted payment transaction',
  })
  review(
    @Param('trxId') trxId: string,
    @Body() dto: ReviewPaymentTransactionDto,
  ) {
    return this.payments.review(trxId, dto.status);
  }

  @Public()
  @Get('status')
  @ApiOperation({ summary: 'Get payment transaction review status' })
  getStatus(@Query() query: TransactionStatusQueryDto) {
    return this.payments.getStatus(query.trx_id);
  }
}
