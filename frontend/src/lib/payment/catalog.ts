export const plans = [
	{ id: 'plus', name: 'Plus', amount: 129, credits: '20,000' },
	{ id: 'pro', name: 'Pro', amount: 299, credits: '60,000' },
	{ id: 'max', name: 'Max', amount: 499, credits: '100,000' }
] as const;
export const paymentMethods = ['bKash', 'Nagad', 'Rocket', 'Upay', 'Binance'] as const;
export const receiverNumber = '01798735945';
export const binanceNumber = '1026765783';

export type PlanId = (typeof plans)[number]['id'];
export type PaymentMethod = (typeof paymentMethods)[number];
