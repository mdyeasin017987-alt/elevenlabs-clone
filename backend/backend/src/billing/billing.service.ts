import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../database/database.service.js';
import { billingPayments, billingSubscriptions, users } from '../db/schema.js';
import { BILLING_PLANS, getPaidPlan } from './billing-plans.js';
import { isValidXelPaySignature } from './xelpay-signature.js';

type PaymentEvent = {
  event: 'payment.success';
  order_id: string;
  amount: number;
  trx_id: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parsePaymentEvent(value: unknown): PaymentEvent {
  if (
    !isRecord(value) ||
    value.event !== 'payment.success' ||
    typeof value.order_id !== 'string' ||
    typeof value.amount !== 'number' ||
    !Number.isFinite(value.amount) ||
    typeof value.trx_id !== 'string' ||
    value.trx_id.length === 0
  ) {
    throw new BadRequestException('Invalid XelPay payment event');
  }

  return value as PaymentEvent;
}

@Injectable()
export class BillingService {
  constructor(
    private readonly database: DatabaseService,
    private readonly config: ConfigService,
  ) {}

  listPlans() {
    return BILLING_PLANS.map((plan) => {
      if (plan.id === 'free') return { ...plan, available: true };

      const priceBdt = this.planAmount(plan.id);
      return {
        ...plan,
        ...(priceBdt ? { priceBdt } : {}),
        available: Boolean(
          priceBdt &&
          this.config.get<string>('XELPAY_SECRET_KEY') &&
          this.config.get<string>('XELPAY_WEBHOOK_SECRET'),
        ),
      };
    });
  }

  async getSubscription(userId: string) {
    const [subscription] = await this.database.db
      .select()
      .from(billingSubscriptions)
      .where(eq(billingSubscriptions.userId, userId))
      .limit(1);
    const plan = subscription && getPaidPlan(subscription.planId);

    if (!subscription || !plan || subscription.currentPeriodEnd <= new Date()) {
      return {
        planId: 'free',
        planName: 'Free',
        status: 'free',
        cancelAtPeriodEnd: false,
        billingEnabled: this.isConfigured(),
      };
    }

    return {
      planId: plan.id,
      planName: plan.name,
      status: 'active',
      currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
      cancelAtPeriodEnd: false,
      billingEnabled: this.isConfigured(),
    };
  }

  listInvoices() {
    return [];
  }

  async createCheckoutSession(
    user: { id: string; email: string; name: string | null },
    planId: string,
  ) {
    const plan = getPaidPlan(planId);
    if (!plan) throw new BadRequestException('Choose a paid plan');

    const amountBdt = this.planAmount(plan.id);
    if (!amountBdt || !this.isConfigured()) {
      throw new ServiceUnavailableException(
        'XelPay is not configured. Set its API key, webhook secret, and plan prices.',
      );
    }

    const orderId = randomUUID();
    await this.database.db.insert(billingPayments).values({
      orderId,
      userId: user.id,
      planId: plan.id,
      amountBdt,
    });

    try {
      const response = await fetch(
        'https://www.xelpay.site/v1/payment/create',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.config.getOrThrow<string>('XELPAY_SECRET_KEY')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountBdt,
            order_id: orderId,
            customer_name: user.name ?? undefined,
            customer_email: user.email,
            product_name: `${plan.name} plan - 30 days`,
          }),
          signal: AbortSignal.timeout(15_000),
        },
      );

      const result: unknown = await response.json();
      if (
        !response.ok ||
        !isRecord(result) ||
        result.success !== true ||
        typeof result.payment_url !== 'string'
      ) {
        throw new BadGatewayException(
          'XelPay did not create a payment session',
        );
      }

      const paymentUrl = new URL(result.payment_url);
      if (
        paymentUrl.protocol !== 'https:' ||
        paymentUrl.hostname !== 'www.xelpay.site'
      ) {
        throw new BadGatewayException('XelPay returned an invalid payment URL');
      }

      return { url: paymentUrl.toString() };
    } catch (error) {
      if (error instanceof BadGatewayException) throw error;
      throw new BadGatewayException(
        'Unable to create a XelPay payment session',
      );
    }
  }

  createPortalSession() {
    throw new ServiceUnavailableException(
      'XelPay does not provide a billing portal. Renew or change plans by creating a new checkout.',
    );
  }

  async handleWebhook(
    rawBody: Buffer | undefined,
    signature: string | undefined,
  ) {
    if (!rawBody || !signature) {
      throw new BadRequestException('Missing raw body or XelPay signature');
    }
    const secret = this.config.get<string>('XELPAY_WEBHOOK_SECRET');
    if (!secret)
      throw new ServiceUnavailableException('XelPay webhook is not configured');
    if (!isValidXelPaySignature(rawBody, signature, secret)) {
      throw new UnauthorizedException('Invalid XelPay signature');
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody.toString('utf8'));
    } catch {
      throw new BadRequestException('Invalid XelPay webhook JSON');
    }

    const event = parsePaymentEvent(payload);
    await this.activatePayment(event.order_id, event.amount, event.trx_id);
    return { received: true };
  }

  async verifyPayment(orderId: string, userId: string) {
    const [payment] = await this.database.db
      .select()
      .from(billingPayments)
      .where(
        and(
          eq(billingPayments.orderId, orderId),
          eq(billingPayments.userId, userId),
        ),
      )
      .limit(1);
    if (!payment) throw new NotFoundException('Payment order not found');
    if (payment.status === 'succeeded')
      return { status: 'success', order_id: orderId };
    if (!this.config.get<string>('XELPAY_SECRET_KEY')) {
      throw new ServiceUnavailableException('XelPay is not configured');
    }

    const endpoint = new URL('https://www.xelpay.site/v1/payment/verify');
    endpoint.searchParams.set('order_id', orderId);
    let response: Response;
    try {
      response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${this.config.getOrThrow<string>('XELPAY_SECRET_KEY')}`,
        },
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new BadGatewayException('Unable to verify payment with XelPay');
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      throw new BadGatewayException(
        'XelPay returned an invalid verification response',
      );
    }
    if (
      !response.ok ||
      !isRecord(result) ||
      result.success !== true ||
      typeof result.status !== 'string'
    ) {
      throw new BadGatewayException('XelPay could not verify this payment');
    }
    if (result.status !== 'success')
      return { status: result.status, order_id: orderId };
    if (
      result.order_id !== orderId ||
      typeof result.amount !== 'number' ||
      typeof result.trx_id !== 'string'
    ) {
      throw new BadGatewayException(
        'XelPay returned mismatched payment details',
      );
    }

    await this.activatePayment(orderId, result.amount, result.trx_id);
    return { status: 'success', order_id: orderId };
  }

  private async activatePayment(
    orderId: string,
    amount: number,
    trxId: string,
  ) {
    await this.database.db.transaction(async (tx) => {
      const [payment] = await tx
        .select()
        .from(billingPayments)
        .where(eq(billingPayments.orderId, orderId))
        .limit(1);
      if (!payment) throw new NotFoundException('Payment order not found');
      if (payment.amountBdt !== amount) {
        throw new BadRequestException(
          'Payment amount does not match the order',
        );
      }
      if (payment.status === 'succeeded') {
        if (payment.trxId !== trxId) {
          throw new ConflictException('Payment order was already fulfilled');
        }
        return;
      }
      if (payment.status !== 'pending') {
        throw new ConflictException('Payment order is not pending');
      }

      const [claimed] = await tx
        .update(billingPayments)
        .set({ status: 'succeeded', trxId, paidAt: new Date() })
        .where(
          and(
            eq(billingPayments.id, payment.id),
            eq(billingPayments.status, 'pending'),
          ),
        )
        .returning({ id: billingPayments.id });
      if (!claimed) return;

      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, payment.userId))
        .for('update');
      const [current] = await tx
        .select()
        .from(billingSubscriptions)
        .where(eq(billingSubscriptions.userId, payment.userId))
        .limit(1);
      const now = new Date();
      const renewFrom =
        current?.planId === payment.planId && current.currentPeriodEnd > now
          ? current.currentPeriodEnd
          : now;
      const currentPeriodEnd = new Date(renewFrom);
      currentPeriodEnd.setUTCDate(currentPeriodEnd.getUTCDate() + 30);

      await tx
        .insert(billingSubscriptions)
        .values({
          userId: payment.userId,
          planId: payment.planId,
          currentPeriodEnd,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: billingSubscriptions.userId,
          set: { planId: payment.planId, currentPeriodEnd, updatedAt: now },
        });
    });
  }

  private planAmount(planId: 'creator' | 'pro'): number | undefined {
    return this.config.get<number>(
      planId === 'creator'
        ? 'XELPAY_CREATOR_AMOUNT_BDT'
        : 'XELPAY_PRO_AMOUNT_BDT',
    );
  }

  private isConfigured() {
    return Boolean(
      this.config.get<string>('XELPAY_SECRET_KEY') &&
      this.config.get<string>('XELPAY_WEBHOOK_SECRET'),
    );
  }
}
