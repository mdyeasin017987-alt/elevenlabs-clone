import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DatabaseService } from '../database/database.service.js';
import type { User } from '../db/schema.js';
import { PaymentsService } from './payments.service.js';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let insertValues: ReturnType<typeof vi.fn>;
  let insertReturning: ReturnType<typeof vi.fn>;
  let statusLimit: ReturnType<typeof vi.fn>;
  let reviewUpdateReturning: ReturnType<typeof vi.fn>;
  let reviewStatusLimit: ReturnType<typeof vi.fn>;
  let ledgerInsertValues: ReturnType<typeof vi.fn>;

  const user: User = {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'user@example.com',
    name: null,
    workspaceName: null,
    preferences: {},
    passwordHash: null,
    googleId: null,
    role: 'user',
    isVerified: true,
    verificationToken: null,
    verificationTokenExpiresAt: null,
    resetToken: null,
    resetTokenExpiresAt: null,
    refreshTokenHash: null,
    tokenVersion: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    insertReturning = vi.fn().mockResolvedValue([{ id: 'transaction-id' }]);
    insertValues = vi.fn().mockReturnValue({
      onConflictDoNothing: vi.fn().mockReturnValue({
        returning: insertReturning,
      }),
    });
    statusLimit = vi.fn().mockResolvedValue([{ status: 'PENDING' }]);
    reviewUpdateReturning = vi.fn().mockResolvedValue([
      {
        trxId: 'VERIFY123',
        userId: user.id,
        planId: 'pro',
      },
    ]);
    reviewStatusLimit = vi.fn().mockResolvedValue([]);
    ledgerInsertValues = vi.fn().mockResolvedValue(undefined);
    const tx = {
      update: vi.fn().mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: reviewUpdateReturning,
          }),
        }),
      }),
      select: vi.fn((selection: { status?: unknown }) => ({
        from: vi.fn().mockReturnValue({
          where: vi.fn(() => ({ limit: reviewStatusLimit })),
        }),
      })),
      insert: vi.fn().mockReturnValue({ values: ledgerInsertValues }),
    };
    const database = {
      db: {
        insert: vi.fn().mockReturnValue({ values: insertValues }),
        select: vi.fn().mockReturnValue({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({ limit: statusLimit }),
          }),
        }),
        transaction: vi.fn(
          (callback: (transaction: typeof tx) => Promise<unknown>) =>
            callback(tx),
        ),
      },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: DatabaseService, useValue: database },
      ],
    }).compile();

    service = moduleRef.get(PaymentsService);
  });

  it('stores the server-selected plan price and authenticated user', async () => {
    const result = await service.create(user, {
      planId: 'plus',
      method: 'bKash',
      trxId: 'abcd1234',
      senderInfo: '01700000000',
    });

    expect(result).toEqual({ id: 'transaction-id' });
    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: user.id,
        userEmail: user.email,
        planId: 'plus',
        amountBdt: 129,
        trxId: 'ABCD1234',
      }),
    );
  });

  it('rejects duplicate transaction IDs', async () => {
    insertReturning.mockResolvedValue([]);

    await expect(
      service.create(user, {
        planId: 'pro',
        method: 'Nagad',
        trxId: 'DUPLICATE1',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('normalizes transaction IDs when looking up status', async () => {
    await expect(service.getStatus('abcd1234')).resolves.toEqual({
      trx_id: 'ABCD1234',
      status: 'PENDING',
    });
  });

  it('reports an unknown transaction', async () => {
    statusLimit.mockResolvedValue([]);

    await expect(service.getStatus('MISSING1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('grants the selected monthly allowance atomically when payment is verified', async () => {
    await expect(service.review('verify123', 'VERIFIED')).resolves.toEqual({
      trx_id: 'VERIFY123',
      status: 'VERIFIED',
    });

    expect(ledgerInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: user.id,
        type: 'grant',
        status: 'settled',
        creditsDelta: 60_000,
        description: 'Pro plan payment VERIFY123',
      }),
    );
  });

  it('does not grant credits for a rejected payment', async () => {
    await service.review('VERIFY123', 'REJECTED');

    expect(ledgerInsertValues).not.toHaveBeenCalled();
  });

  it('grants the full purchased allowance when a higher plan is bought', async () => {
    await service.review('VERIFY123', 'VERIFIED');

    expect(ledgerInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({ creditsDelta: 60_000 }),
    );
  });

  it('grants credits for a second purchase of the same plan', async () => {
    await service.review('VERIFY123', 'VERIFIED');

    expect(ledgerInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({ creditsDelta: 60_000 }),
    );
  });

  it('grants credits when a lower plan is purchased while a higher plan exists', async () => {
    reviewUpdateReturning.mockResolvedValue([
      { trxId: 'VERIFY123', userId: user.id, planId: 'plus' },
    ]);
    await service.review('VERIFY123', 'VERIFIED');

    expect(ledgerInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({ creditsDelta: 20_000 }),
    );
  });

  it('does not grant credits twice when the same verification is retried', async () => {
    reviewUpdateReturning.mockResolvedValue([]);
    reviewStatusLimit.mockResolvedValue([{ status: 'VERIFIED' }]);

    await expect(service.review('VERIFY123', 'VERIFIED')).resolves.toEqual({
      trx_id: 'VERIFY123',
      status: 'VERIFIED',
    });

    expect(ledgerInsertValues).not.toHaveBeenCalled();
  });
});
