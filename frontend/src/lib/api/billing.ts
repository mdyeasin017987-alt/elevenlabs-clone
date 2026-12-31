import {
	billingInvoiceSchema,
	billingPlanSchema,
	billingPaymentVerificationSchema,
	billingSessionSchema,
	billingSubscriptionSchema,
	s
} from '#lib/schemas/index.js';
import type {
	BillingInvoice,
	BillingPaymentVerification,
	BillingPlan,
	BillingSessionResult,
	BillingSubscription
} from '#lib/types/billing';
import type { CallContext } from './auth';
import { apiClient } from './client';
import type { Result } from './result';

export async function listBillingPlans(ctx?: CallContext): Promise<Result<BillingPlan[]>> {
	return apiClient.request({
		method: 'GET',
		path: '/billing/plans',
		schema: s.array(billingPlanSchema),
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function getSubscription(
	ctx?: CallContext
): Promise<Result<BillingSubscription>> {
	return apiClient.request({
		method: 'GET',
		path: '/billing/subscription',
		schema: billingSubscriptionSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function createCheckoutSession(
	planId: string,
	ctx?: CallContext
): Promise<Result<BillingSessionResult>> {
	return apiClient.request({
		method: 'POST',
		path: '/billing/checkout-session',
		body: { planId },
		schema: billingSessionSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function createBillingPortalSession(
	ctx?: CallContext
): Promise<Result<BillingSessionResult>> {
	return apiClient.request({
		method: 'POST',
		path: '/billing/portal-session',
		schema: billingSessionSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function verifyBillingPayment(
	orderId: string,
	ctx?: CallContext
): Promise<Result<BillingPaymentVerification>> {
	return apiClient.request({
		method: 'GET',
		path: '/billing/payment/verify',
		query: { order_id: orderId },
		schema: billingPaymentVerificationSchema,
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}

export async function listBillingInvoices(
	ctx?: CallContext
): Promise<Result<BillingInvoice[]>> {
	return apiClient.request({
		method: 'GET',
		path: '/billing/invoices',
		schema: s.array(billingInvoiceSchema),
		signal: ctx?.signal,
		fetchImpl: ctx?.fetchImpl,
		mockSessionHint: ctx?.mockSessionHint
	});
}
