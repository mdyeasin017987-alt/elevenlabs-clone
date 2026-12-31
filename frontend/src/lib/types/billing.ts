export interface BillingPlan {
	readonly id: string;
	readonly name: string;
	readonly description: string;
	readonly priceMonthlyUsdCents: number;
	readonly priceBdt?: number;
	readonly includedCreditsPerMonth: number;
	readonly features: readonly string[];
	readonly available: boolean;
}

export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled' | 'free';

export interface BillingSubscription {
	readonly planId: string;
	readonly planName: string;
	readonly status: SubscriptionStatus;
	readonly currentPeriodEnd?: string;
	readonly cancelAtPeriodEnd: boolean;
	readonly billingEnabled: boolean;
}

export interface BillingSessionResult {
	readonly url: string;
}

export interface BillingPaymentVerification {
	readonly order_id: string;
	readonly status: string;
}

export interface BillingInvoice {
	readonly id: string;
	readonly amountUsdCents: number;
	readonly currency: string;
	readonly status: 'paid' | 'open' | 'void' | 'uncollectible';
	readonly issuedAt: string;
	readonly invoiceUrl?: string;
}
