import { redirect } from '@sveltejs/kit';
import { getApiConfig } from '#lib/api/config';

export function load({ url }) {
	const config = getApiConfig();

	if (!config.isMockMode) {
		throw redirect(303, `/sign-in?redirectTo=${encodeURIComponent(`${url.pathname}${url.search}`)}&reason=expired`);
	}

	return {
		isMockMode: true,
		isConfigured: !config.configError
	};
}
