import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import { paymentTransactions, usageLedger } from '../db/schema.js';
import type { User } from '../db/schema.js';
import {
  isPaymentPlanId,
  PAYMENT_PLANS,
  type PaymentPlanId,
  type PaymentReviewStatus,
} from '../billing/plan-catalog.js';

type CreatePaymentInput = {
  planId: PaymentPlanId;
  method: 'bKash' | 'Nagad' | 'Rocket' | 'Upay' | 'Binance';
  trxId: string;
  senderInfo?: string | null;
};

function normalizeTrxId(trxId: string): string {
  return trxId.trim().toUpperCase();
}

@Injectable()
export class PaymentsService {
  constructor(private readonly database: DatabaseService) {}

  async create(user: User, input: CreatePaymentInput) {
    const trxId = normalizeTrxId(input.trxId);
    const [transaction] = await this.database.db
      .insert(paymentTransactions)
      .values({
        userId: user.id,
        userEmail: user.email,
        planId: input.planId,
        amountBdt: PAYMENT_PLANS[input.planId].amountBdt,
        method: input.method,
        trxId,
        senderInfo: input.senderInfo?.trim() || null,
      })
      .onConflictDoNothing({ target: paymentTransactions.trxId })
      .returning({ id: paymentTransactions.id });

    if (!transaction) {
      throw new ConflictException(
        'This transaction ID has already been submitted.',
      );
    }

    return transaction;
  }

  async listPending() {
    return this.database.db
      .select({
        id: paymentTransactions.id,
        userEmail: paymentTransactions.userEmail,
        planId: paymentTransactions.planId,
        amountBdt: paymentTransactions.amountBdt,
        method: paymentTransactions.method,
        trxId: paymentTransactions.trxId,
        senderInfo: paymentTransactions.senderInfo,
        createdAt: paymentTransactions.createdAt,
      })
      .from(paymentTransactions)
      .where(eq(paymentTransactions.status, 'PENDING'))
      .orderBy(asc(paymentTransactions.createdAt));
  }

  async review(trxId: string, status: PaymentReviewStatus) {
    trxId = normalizeTrxId(trxId);
    return this.database.db.transaction(async (tx) => {
      const [transaction] = await tx
        .update(paymentTransactions)
        .set({ status, reviewedAt: new Date() })
        .where(
          and(
            eq(paymentTransactions.trxId, trxId),
            eq(paymentTransactions.status, 'PENDING'),
          ),
        )
        .returning({
          trxId: paymentTransactions.trxId,
          userId: paymentTransactions.userId,
          planId: paymentTransactions.planId,
        });

      if (!transaction) {
        const [existing] = await tx
          .select({ status: paymentTransactions.status })
          .from(paymentTransactions)
          .where(eq(paymentTransactions.trxId, trxId))
          .limit(1);

        if (!existing) {
          throw new NotFoundException('Transaction not found.');
        }
        if (existing.status === status) {
          return { trx_id: trxId, status };
        }

        throw new ConflictException(
          `Transaction has already been reviewed as ${existing.status}.`,
        );
      }

      if (status === 'VERIFIED') {
        if (!transaction.userId || !transaction.planId) {
          throw new BadRequestException(
            'This transaction is missing its user or plan and cannot be verified.',
          );
        }
        if (!isPaymentPlanId(transaction.planId)) {
          throw new BadRequestException(
            'This transaction has an unsupported plan and cannot be verified.',
          );
        }

        const plan = PAYMENT_PLANS[transaction.planId];
        // Every separately verified payment purchases a fresh credit allowance.
        // Repeated or lower-tier purchases therefore still add their full credits.
        await tx.insert(usageLedger).values({
          userId: transaction.userId,
          type: 'grant',
          status: 'settled',
          creditsDelta: plan.monthlyCredits,
          characters: 0,
          description: `${plan.name} plan payment ${trxId}`,
        });
      }

      return { trx_id: trxId, status };
    });
  }

  async getStatus(trxId: string) {
    trxId = normalizeTrxId(trxId);
    const [transaction] = await this.database.db
      .select({ status: paymentTransactions.status })
      .from(paymentTransactions)
      .where(eq(paymentTransactions.trxId, trxId))
      .limit(1);

    if (!transaction) {
      throw new NotFoundException('Transaction not found.');
    }

    return { trx_id: trxId, status: transaction.status };
  }
}
