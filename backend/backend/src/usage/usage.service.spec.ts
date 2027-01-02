import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service.js';
import { ModelsService } from '../models/models.service.js';
import { UsageService } from './usage.service.js';

async function createService(
  planRank: number,
  monthlyCredits?: number,
  grantedCredits = 20_000,
) {
  const results = [
    [{ net: '-250' }],
    [{ planRank, grantedCredits }],
    [{ total: '250' }],
    [{ total: '0' }],
  ];
  let queryIndex = 0;
  const database = {
    db: {
      select: vi.fn(() => {
        const rows = results[queryIndex++];
        return {
          from: vi.fn(() => ({
            where: vi.fn().mockResolvedValue(rows),
          })),
        };
      }),
    },
  };
  const config = {
    get: vi.fn(() => monthlyCredits),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      UsageService,
      { provide: DatabaseService, useValue: database },
      { provide: ConfigService, useValue: config },
      { provide: ModelsService, useValue: {} },
    ],
  }).compile();

  return moduleRef.get(UsageService);
}

describe('UsageService monthly plan limits', () => {
  it('uses the verified paid plan as the total monthly limit', async () => {
    const service = await createService(1);

    await expect(service.getSummary('user-id')).resolves.toMatchObject({
      planId: 'plus',
      planName: 'Plus',
      creditsLimit: 20_000,
      creditsUsed: 250,
      creditsRemaining: 19_750,
    });
  });

  it('adds credits from separately verified purchases to the monthly limit', async () => {
    const service = await createService(2, undefined, 120_000);

    await expect(service.getSummary('user-id')).resolves.toMatchObject({
      planId: 'pro',
      creditsLimit: 120_000,
      creditsRemaining: 119_750,
    });
  });

  it('uses the configured free allowance when there is no paid plan', async () => {
    const service = await createService(0, 8_000);

    await expect(service.getSummary('user-id')).resolves.toMatchObject({
      planId: 'free',
      planName: 'Free',
      creditsLimit: 8_000,
      creditsRemaining: 7_750,
    });
  });
});
