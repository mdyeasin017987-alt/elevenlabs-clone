export const BILLING_PLANS = [
  {
    id: 'free',
    name: 'Free',
    description:
      'Explore Bangla and English voices with monthly starter credits.',
    priceMonthlyUsdCents: 0,
    includedCreditsPerMonth: 10000,
    features: [
      '10,000 credits / month',
      'Standard voice library',
      'MP3 downloads',
    ],
  },
  {
    id: 'creator',
    name: 'Creator',
    description:
      'Higher monthly limits, WAV exports, and instant voice cloning.',
    priceMonthlyUsdCents: 1900,
    includedCreditsPerMonth: 100000,
    features: [
      '100,000 credits / month',
      'Instant voice cloning',
      'Commercial usage license',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'Production scale synthesis with priority queue access.',
    priceMonthlyUsdCents: 7900,
    includedCreditsPerMonth: 500000,
    features: [
      '500,000 credits / month',
      'Priority TTS queue',
      'Team workspace seats',
    ],
  },
] as const;

export type PaidPlanId = 'creator' | 'pro';
type PaidPlan = Extract<(typeof BILLING_PLANS)[number], { id: PaidPlanId }>;

export function getPaidPlan(planId: string): PaidPlan | undefined {
  return BILLING_PLANS.find(
    (plan): plan is PaidPlan => plan.id === planId && plan.id !== 'free',
  );
}
