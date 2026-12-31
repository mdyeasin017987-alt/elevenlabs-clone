import { getApiConfig, joinApiUrl } from '#lib/api/config';

/** Browser যা পাঠায় তা বিশ্বাস না করে, token দিয়ে Nest API-কে জিজ্ঞেস করে user কে। */
export async function getUserFromToken(token: string, fetchFn: typeof fetch) {
	if (!token) return null;
	const response = await fetchFn(joinApiUrl(getApiConfig().apiBaseUrl, '/auth/me'), {
		headers: { authorization: `Bearer ${token}` }
	});
	if (response.status === 401) return null;
	if (!response.ok) throw new Error(`auth/me failed: ${response.status}`);
	const body = await response.json();
	const user = body.user ?? body.data?.user;
	return user?.id ? (user as { id: string; email: string; fullName: string }) : null;
}
