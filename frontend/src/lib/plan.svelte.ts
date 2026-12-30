import { getApiConfig } from '#lib/api/config';
import { refreshSession } from '#lib/api/auth';
import { getUsageSummary } from '#lib/api/usage';

export type PlanStatus = 'loading' | 'guest' | 'free' | 'pro' | 'unknown';

const FREE_PLANS = ['free', 'starter'];

export const plan = $state<{ status: PlanStatus }>({ status: 'loading' });

let pending: Promise<void> | null = null;

async function resolve(): Promise<PlanStatus> {
	if (!getApiConfig().isMockMode) {
		const session = await refreshSession();
		if (!session.ok || !session.data.user) return 'guest';
	}
	const usage = await getUsageSummary({ mockSessionHint: true });
	if (!usage.ok) return 'unknown';
	return FREE_PLANS.includes(usage.data.planId) ? 'free' : 'pro';
}

/** Re-checks on every call; callers that mount together share one request. */
export function loadPlan() {
	pending ??= resolve()
		.then((status) => {
			plan.status = status;
		})
		.finally(() => {
			pending = null;
		});
	return pending;
}
