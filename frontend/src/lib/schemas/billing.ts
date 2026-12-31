import { s } from './schema';

export const billingPlanSchema = s.object({
	id: s.string({ min: 1 }),
	name: s.string({ min: 1 }),
	description: s.string(),
	priceMonthlyUsdCents: s.number({ integer: true, min: 0 }),
	priceBdt: s.number({ integer: true, min: 1 }).optional(),
	includedCreditsPerMonth: s.number({ integer: true, min: 0 }),
	features: s.array(s.string()),
	available: s.boolean()
});

export const billingSubscriptionSchema = s.object({
	planId: s.string({ min: 1 }),
	planName: s.string({ min: 1 }),
	status: s.oneOf(['active', 'trialing', 'past_due', 'canceled', 'free']),
	currentPeriodEnd: s.string({ isoDate: true }).optional(),
	cancelAtPeriodEnd: s.boolean(),
	billingEnabled: s.boolean()
});

export const billingSessionSchema = s.object({
	url: s.safeUrl()
});

export const billingPaymentVerificationSchema = s.object({
	order_id: s.string({ min: 1 }),
	status: s.string({ min: 1 })
});

export const billingInvoiceSchema = s.object({
	id: s.string({ min: 1 }),
	amountUsdCents: s.number({ integer: true, min: 0 }),
	currency: s.string({ min: 3, max: 10 }),
	status: s.oneOf(['paid', 'open', 'void', 'uncollectible']),
	issuedAt: s.string({ isoDate: true }),
	invoiceUrl: s.safeUrl().optional()
});
