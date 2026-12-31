export type QueryParamValue = string | number | boolean | null | undefined;

export function buildQueryString(params?: Record<string, QueryParamValue>): string {
	if (!params) return '';
	const search = new URLSearchParams();
	const keys = Object.keys(params).sort();

	for (const key of keys) {
		const value = params[key];
		if (value === undefined || value === null || value === '') continue;
		search.set(key, String(value));
	}

	const serialized = search.toString();
	return serialized ? `?${serialized}` : '';
}

export function appendQueryParams(path: string, params?: Record<string, QueryParamValue>): string {
	const qs = buildQueryString(params);
	if (!qs) return path;
	return path.includes('?') ? `${path}&${qs.slice(1)}` : `${path}${qs}`;
}
