import { getApiConfig } from '#lib/api/config';

export function load() {
	const config = getApiConfig();

	return {
		isMockMode: config.isMockMode,
		isConfigured: !config.configError
	};
}
