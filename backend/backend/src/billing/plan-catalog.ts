export const FREE_MONTHLY_CREDITS = 6_000;

export const PAYMENT_PLAN_IDS = ['plus', 'pro', 'max'] as const;

export const PAYMENT_PLANS = {
  plus: { name: 'Plus', amountBdt: 129, monthlyCredits: 20_000 },
  pro: { name: 'Pro', amountBdt: 299, monthlyCredits: 60_000 },
  max: { name: 'Max', amountBdt: 499, monthlyCredits: 100_000 },
} as const;

export type PaymentPlanId = (typeof PAYMENT_PLAN_IDS)[number];
export type PaymentReviewStatus = 'VERIFIED' | 'REJECTED';

export function isPaymentPlanId(value: string): value is PaymentPlanId {
  return PAYMENT_PLAN_IDS.some((planId) => planId === value);
}
