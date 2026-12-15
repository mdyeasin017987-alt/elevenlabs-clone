import { Injectable, ServiceUnavailableException } from '@nestjs/common';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    description: 'Explore Bangla and English voices with monthly starter credits.',
    priceMonthlyUsdCents: 0,
    includedCreditsPerMonth: 10000,
    features: ['10,000 credits / month', 'Standard voice library', 'MP3 downloads'],
    available: true,
  },
  {
    id: 'creator',
    name: 'Creator',
    description: 'Higher monthly limits, WAV exports, and instant voice cloning.',
    priceMonthlyUsdCents: 1900,
    includedCreditsPerMonth: 100000,
    features: ['100,000 credits / month', 'Instant voice cloning', 'Commercial usage license'],
    available: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'Production scale synthesis with priority queue access.',
    priceMonthlyUsdCents: 7900,
    includedCreditsPerMonth: 500000,
    features: ['500,000 credits / month', 'Priority TTS queue', 'Team workspace seats'],
    available: false,
  },
] as const;

@Injectable()
export class BillingService {
  listPlans() {
    return PLANS;
  }

  getSubscription() {
    return {
      planId: 'free',
      planName: 'Free',
      status: 'free',
      cancelAtPeriodEnd: false,
      billingEnabled: false,
    };
  }

  listInvoices() {
    return [];
  }

  createCheckoutSession() {
    throw new ServiceUnavailableException(
      'Paid checkout is not enabled. Configure a payment provider before accepting subscriptions.',
    );
  }

  createPortalSession() {
    throw new ServiceUnavailableException(
      'Billing portal is not enabled because no payment provider is configured.',
    );
  }
}
