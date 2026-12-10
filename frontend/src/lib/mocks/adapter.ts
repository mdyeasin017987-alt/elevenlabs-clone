import type { AuthUser, LoginInput, RegisterInput } from '#lib/types/auth';
import type { ApiErrorEnvelope, ApiSuccessEnvelope, PaginationMeta } from '#lib/types/api';
import type { HistoryItem } from '#lib/types/history';
import type { CreateProjectInput, Project, UpdateProjectInput } from '#lib/types/project';
import type { CreateTtsGenerationInput, TtsGeneration } from '#lib/types/tts';
import type { UsageLedgerEntry, UsageSummary } from '#lib/types/usage';
import type { UpdatePreferencesInput, UpdateProfileInput, UserPreferences } from '#lib/types/user';
import type { Voice, VoiceClone } from '#lib/types/voice';
import { createMockToneWavDataUri, sanitizeFilename, truncateText } from '#lib/utils/index.js';
import {
	MOCK_CLONE_CONSTRAINTS,
	MOCK_MODELS,
	MOCK_VOICES,
	MOCK_VOICE_CATEGORIES
} from './fixtures/catalog';
import {
	MOCK_BILLING_PLANS,
	MOCK_DEMO_CREDENTIALS,
	MOCK_SUBSCRIPTION,
	createInitialMockClones,
	createInitialMockHistory,
	createInitialMockPreferences,
	createInitialMockProjects,
	createInitialMockUsage,
	createInitialMockUsageLedger,
	createInitialMockUser
} from './fixtures/user';

const MOCK_STORAGE_KEY = 'vocalis-mock-db-v1';
export const MOCK_SESSION_COOKIE = 'vocalis-mock-session';

interface MockAccountRecord {
	user: AuthUser;
	password: string;
	preferences: UserPreferences;
}

interface MockGenerationInternal extends TtsGeneration {
	pollCount: number;
}

interface MockCloneInternal extends VoiceClone {
	pollCount: number;
}

interface MockDatabase {
	authenticatedEmail: string | null;
	accounts: Record<string, MockAccountRecord>;
	usage: UsageSummary;
	usageLedger: UsageLedgerEntry[];
	projects: Project[];
	history: HistoryItem[];
	generations: Record<string, MockGenerationInternal>;
	idempotencyMap: Record<string, string>;
	clones: MockCloneInternal[];
	customVoices: Voice[];
}

function createSeedDatabase(): MockDatabase {
	const demoUser = createInitialMockUser();
	const demoPrefs = createInitialMockPreferences();
	return {
		authenticatedEmail: null,
		accounts: {
			[demoUser.email.toLowerCase()]: {
				user: demoUser,
				password: MOCK_DEMO_CREDENTIALS.password,
				preferences: demoPrefs
			}
		},
		usage: createInitialMockUsage(),
		usageLedger: createInitialMockUsageLedger(),
		projects: createInitialMockProjects(),
		history: createInitialMockHistory(),
		generations: {},
		idempotencyMap: {},
		clones: createInitialMockClones().map((c) => ({ ...c, pollCount: 2 })),
		customVoices: []
	};
}

let memoryDb: MockDatabase = createSeedDatabase();

function hasBrowserSessionCookie(): boolean {
	if (typeof document === 'undefined') return false;
	return document.cookie
		.split(';')
		.some((part) => part.trim().startsWith(`${MOCK_SESSION_COOKIE}=1`));
}

function setBrowserSessionCookie(active: boolean): void {
	if (typeof document === 'undefined') return;
	if (active) {
		document.cookie = `${MOCK_SESSION_COOKIE}=1; path=/; SameSite=Lax`;
	} else {
		document.cookie = `${MOCK_SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
	}
}

function loadDb(): MockDatabase {
	if (typeof window === 'undefined') {
		return memoryDb;
	}
	try {
		const raw = window.localStorage.getItem(MOCK_STORAGE_KEY);
		if (raw) {
			const parsed = JSON.parse(raw) as Partial<MockDatabase>;
			if (parsed && typeof parsed === 'object' && parsed.accounts) {
				memoryDb = {
					...createSeedDatabase(),
					...parsed
				};
			}
		}
	} catch {
		// Ignore blocked/corrupted storage and use in-memory seed.
	}
	return memoryDb;
}

function saveDb(db: MockDatabase): void {
	memoryDb = db;
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(db));
	} catch {
		// Ignore quota/private-mode storage errors.
	}
}

export function resetMockDatabase(): void {
	memoryDb = createSeedDatabase();
	setBrowserSessionCookie(false);
	if (typeof window !== 'undefined') {
		try {
			window.localStorage.removeItem(MOCK_STORAGE_KEY);
		} catch {
			// Ignore.
		}
	}
}

let reqSeq = 0;
function makeMeta() {
	reqSeq += 1;
	return {
		requestId: `req_mock_${String(reqSeq).padStart(4, '0')}`,
		timestamp: new Date().toISOString()
	};
}

function mockOk<T>(status: number, data: T): { status: number; body: ApiSuccessEnvelope<T> } {
	return {
		status,
		body: {
			success: true,
			data,
			meta: makeMeta()
		}
	};
}

function mockPaginated<T>(
	items: readonly T[],
	pageParam: number,
	limitParam: number
): { status: number; body: ApiSuccessEnvelope<T[], PaginationMeta> } {
	const limit = Math.max(1, Math.min(50, limitParam || 12));
	const total = items.length;
	const totalPages = Math.max(0, Math.ceil(total / limit));
	const page = totalPages === 0 ? 1 : Math.max(1, Math.min(pageParam || 1, totalPages));
	const start = (page - 1) * limit;
	const sliced = items.slice(start, start + limit);

	return {
		status: 200,
		body: {
			success: true,
			data: sliced,
			meta: {
				...makeMeta(),
				page,
				limit,
				total,
				totalPages
			}
		}
	};
}

function mockErr(
	status: number,
	code: string,
	message: string,
	details?: Array<{ field?: string; message: string; code?: string }>
): { status: number; body: ApiErrorEnvelope } {
	return {
		status,
		body: {
			success: false,
			error: {
				code,
				message,
				details,
				requestId: makeMeta().requestId
			}
		}
	};
}

function requireActiveAccount(
	db: MockDatabase,
	mockSessionHint?: boolean
): MockAccountRecord | null {
	const hasCookie = mockSessionHint ?? hasBrowserSessionCookie();
	if (db.authenticatedEmail) {
		return db.accounts[db.authenticatedEmail] ?? null;
	}
	// When running under SSR in mock mode with the demo session cookie set, resolve demo account cleanly.
	if (hasCookie) {
		const firstKey = Object.keys(db.accounts)[0];
		return firstKey ? db.accounts[firstKey] : null;
	}
	return null;
}

function allVoices(db: MockDatabase): Voice[] {
	return [...db.customVoices, ...MOCK_VOICES];
}

function parseJsonBody<T>(body: unknown): T | null {
	if (!body) return null;
	if (typeof body === 'string') {
		try {
			return JSON.parse(body) as T;
		} catch {
			return null;
		}
	}
	if (typeof body === 'object') {
		return body as T;
	}
	return null;
}

export interface MockRequestContext {
	readonly method: string;
	readonly pathWithQuery: string;
	readonly body?: unknown;
	readonly headers?: Record<string, string>;
	readonly mockSessionHint?: boolean;
}

export interface MockResponseResult {
	readonly status: number;
	readonly body: unknown;
}

export async function handleMockRequest(ctx: MockRequestContext): Promise<MockResponseResult> {
	const db = loadDb();
	const method = ctx.method.toUpperCase();
	const url = new URL(ctx.pathWithQuery, 'https://mock.vocalis.local');
	const path = url.pathname.replace(/^\/api\/v1/, '') || '/';
	const qs = url.searchParams;

	// ---- AUTH ----
	if (method === 'POST' && path === '/auth/login') {
		const payload = parseJsonBody<LoginInput>(ctx.body);
		if (!payload?.email || !payload?.password) {
			return mockErr(400, 'VALIDATION_ERROR', 'Email and password are required.');
		}
		const emailKey = payload.email.trim().toLowerCase();
		let account = db.accounts[emailKey];
		// Allow existing registered user password verification; reject wrong password.
		if (!account || account.password !== payload.password) {
			return mockErr(401, 'UNAUTHORIZED', 'Invalid email or password.');
		}
		db.authenticatedEmail = emailKey;
		saveDb(db);
		setBrowserSessionCookie(true);
		return mockOk(200, { user: account.user });
	}

	if (method === 'POST' && path === '/auth/register') {
		const payload = parseJsonBody<RegisterInput>(ctx.body);
		if (!payload?.fullName?.trim() || !payload?.email?.trim() || !payload?.password) {
			return mockErr(400, 'VALIDATION_ERROR', 'Full name, email, and password are required.');
		}
		if (payload.password.length < 8) {
			return mockErr(400, 'VALIDATION_ERROR', 'Password must be at least 8 characters.', [
				{ field: 'password', message: 'Password must be at least 8 characters.' }
			]);
		}
		const emailKey = payload.email.trim().toLowerCase();
		if (db.accounts[emailKey]) {
			return mockErr(409, 'CONFLICT', 'An account with this email already exists.', [
				{ field: 'email', message: 'Email is already registered.' }
			]);
		}
		const newUser: AuthUser = {
			id: `usr_${Date.now().toString(36)}`,
			email: emailKey,
			fullName: payload.fullName.trim(),
			workspaceName: `${payload.fullName.trim().split(/\s+/)[0]}'s workspace`,
			emailVerified: true,
			onboardingCompleted: false,
			createdAt: new Date().toISOString()
		};
		const prefs: UserPreferences = {
			...createInitialMockPreferences(),
			role: '',
			purposes: [],
			referralSource: '',
			onboardingCompleted: false,
			onboardingSkipped: false
		};
		db.accounts[emailKey] = { user: newUser, password: payload.password, preferences: prefs };
		db.authenticatedEmail = emailKey;
		saveDb(db);
		setBrowserSessionCookie(true);
		return mockOk(201, { user: newUser, requiresEmailVerification: false });
	}

	if (method === 'POST' && path === '/auth/logout') {
		db.authenticatedEmail = null;
		saveDb(db);
		setBrowserSessionCookie(false);
		return mockOk(200, { message: 'Signed out.' });
	}

	if (method === 'POST' && path === '/auth/refresh') {
		const account = requireActiveAccount(db, ctx.mockSessionHint);
		if (!account) {
			return mockErr(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
		}
		return mockOk(200, { user: account.user });
	}

	if (method === 'GET' && path === '/auth/me') {
		const account = requireActiveAccount(db, ctx.mockSessionHint);
		if (!account) {
			return mockErr(401, 'UNAUTHORIZED', 'Not authenticated.');
		}
		return mockOk(200, { user: account.user });
	}

	if (method === 'POST' && path === '/auth/forgot-password') {
		const payload = parseJsonBody<{ email?: string }>(ctx.body);
		if (!payload?.email?.trim()) {
			return mockErr(400, 'VALIDATION_ERROR', 'Enter a valid email address.');
		}
		return mockOk(200, {
			message: 'If an account matches that email address, password reset instructions have been sent.'
		});
	}

	if (method === 'POST' && path === '/auth/reset-password') {
		const payload = parseJsonBody<{ token?: string; password?: string }>(ctx.body);
		if (!payload?.token?.trim() || payload.token === 'invalid') {
			return mockErr(400, 'VALIDATION_ERROR', 'Reset link is invalid or has expired.');
		}
		if (!payload.password || payload.password.length < 8) {
			return mockErr(400, 'VALIDATION_ERROR', 'Password must be at least 8 characters.');
		}
		return mockOk(200, { message: 'Your password has been reset. You can now sign in.' });
	}

	if (method === 'POST' && path === '/auth/verify-email') {
		const payload = parseJsonBody<{ token?: string }>(ctx.body);
		if (!payload?.token?.trim() || payload.token === 'invalid') {
			return mockErr(400, 'VALIDATION_ERROR', 'Verification code or link is invalid or expired.');
		}
		const account = requireActiveAccount(db, ctx.mockSessionHint);
		if (account) {
			account.user = { ...account.user, emailVerified: true };
			saveDb(db);
		}
		return mockOk(200, { message: 'Email address verified successfully.' });
	}

	if (method === 'POST' && path === '/auth/resend-verification') {
		return mockOk(200, { message: 'If your account requires verification, a fresh link was sent.' });
	}

	// ---- PUBLIC CATALOGUE ----
	if (method === 'GET' && path === '/models') {
		return mockOk(200, [...MOCK_MODELS]);
	}

	const modelMatch = path.match(/^\/models\/([^/]+)$/);
	if (method === 'GET' && modelMatch) {
		const found = MOCK_MODELS.find((m) => m.id === decodeURIComponent(modelMatch[1]));
		if (!found) return mockErr(404, 'NOT_FOUND', 'Model not found.');
		return mockOk(200, found);
	}

	if (method === 'GET' && path === '/voices/categories') {
		const voiceList = allVoices(db);
		const counts = new Map<string, number>();
		for (const v of voiceList) {
			counts.set(v.category, (counts.get(v.category) ?? 0) + 1);
		}
		return mockOk(
			200,
			MOCK_VOICE_CATEGORIES.map((cat) => ({
				...cat,
				count: cat.id === 'all' ? voiceList.length : (counts.get(cat.id) ?? 0)
			}))
		);
	}

	if (method === 'GET' && path === '/voices') {
		const q = (qs.get('q') ?? '').trim().toLowerCase();
		const language = (qs.get('language') ?? '').trim();
		const gender = (qs.get('gender') ?? '').trim().toLowerCase();
		const category = (qs.get('category') ?? '').trim().toLowerCase();
		const sort = qs.get('sort') ?? 'popular';
		const page = Number(qs.get('page') ?? '1');
		const limit = Number(qs.get('limit') ?? '12');

		let list = allVoices(db).filter((v) => {
			if (language && language !== 'all') {
				if (language === 'bangla' || language === 'bn') {
					if (!v.languageCodes.some((c) => c.startsWith('bn'))) return false;
				} else if (language === 'english' || language === 'en') {
					if (!v.languageCodes.some((c) => c.startsWith('en'))) return false;
				} else if (!v.languageCodes.includes(language)) {
					return false;
				}
			}
			if (gender && gender !== 'all' && v.gender?.toLowerCase() !== gender) return false;
			if (category && category !== 'all' && v.category.toLowerCase() !== category) return false;
			if (q) {
				const haystack = [v.name, v.style, v.description, ...v.labels].join(' ').toLowerCase();
				if (!haystack.includes(q)) return false;
			}
			return true;
		});

		if (sort === 'name') {
			list = [...list].sort((a, b) => a.name.localeCompare(b.name));
		}

		return mockPaginated(list, page, limit);
	}

	const voicePreviewMatch = path.match(/^\/voices\/([^/]+)\/preview$/);
	if (method === 'GET' && voicePreviewMatch) {
		const voice = allVoices(db).find((v) => v.id === decodeURIComponent(voicePreviewMatch[1]));
		if (!voice) return mockErr(404, 'NOT_FOUND', 'Voice not found.');
		return mockOk(200, {
			voiceId: voice.id,
			audioUrl: voice.previewUrl,
			sampleText: voice.sampleText
		});
	}

	// ---- VOICE CLONING (must match before /voices/:voiceId) ----
	if (method === 'GET' && path === '/voices/clones') {
		const account = requireActiveAccount(db, ctx.mockSessionHint);
		if (!account) return mockErr(401, 'UNAUTHORIZED', 'Authentication required.');
		for (const clone of db.clones) {
			if (clone.status === 'queued' || clone.status === 'processing') {
				clone.pollCount += 1;
				if (clone.pollCount >= 2) {
					clone.status = 'ready';
					clone.voiceId = `voice-${clone.id}`;
					clone.updatedAt = new Date().toISOString();
					if (!db.customVoices.some((v) => v.id === clone.voiceId)) {
						db.customVoices.unshift({
							id: clone.voiceId,
							name: clone.name,
							description: clone.description || 'User cloned voice (demo)',
							primaryLanguage: clone.languageCode,
							languageCodes: [clone.languageCode],
							style: 'Cloned',
							category: 'narration',
							labels: ['Cloned', 'Custom'],
							sampleText: `Hello! This is ${clone.name}, created in mock cloning mode.`,
							isPublic: false,
							isUserOwned: true,
							supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-bangla-natural'],
							demoPitch: 1.02,
							demoRate: 1
						});
					}
				} else {
					clone.status = 'processing';
					clone.updatedAt = new Date().toISOString();
				}
			}
		}
		saveDb(db);
		return mockOk(200, db.clones.map(({ pollCount: _, ...rest }) => rest));
	}

	if (method === 'POST' && path === '/voices/clones') {
		const account = requireActiveAccount(db, ctx.mockSessionHint);
		if (!account) return mockErr(401, 'UNAUTHORIZED', 'Authentication required.');

		let name = '';
		let description = '';
		let languageCode = 'bn-BD';
		let consentConfirmed = false;
		let files: File[] = [];

		if (ctx.body instanceof FormData) {
			name = String(ctx.body.get('name') ?? '').trim();
			description = String(ctx.body.get('description') ?? '').trim();
			languageCode = String(ctx.body.get('languageCode') ?? 'bn-BD').trim();
			consentConfirmed = String(ctx.body.get('consentConfirmed') ?? '') === 'true';
			files = ctx.body.getAll('files').filter((entry): entry is File => entry instanceof File);
		} else {
			const parsed = parseJsonBody<{
				name?: string;
				description?: string;
				languageCode?: string;
				consentConfirmed?: boolean;
			}>(ctx.body);
			name = parsed?.name?.trim() ?? '';
			description = parsed?.description?.trim() ?? '';
			languageCode = parsed?.languageCode ?? 'bn-BD';
			consentConfirmed = Boolean(parsed?.consentConfirmed);
		}

		if (!name) {
			return mockErr(400, 'VALIDATION_ERROR', 'Clone voice name is required.', [
				{ field: 'name', message: 'Voice name is required.' }
			]);
		}
		if (!consentConfirmed) {
			return mockErr(
				400,
				'VALIDATION_ERROR',
				'You must confirm voice ownership or explicit consent.',
				[{ field: 'consentConfirmed', message: 'Consent confirmation is required.' }]
			);
		}
		if (files.length < MOCK_CLONE_CONSTRAINTS.minFiles) {
			return mockErr(400, 'VALIDATION_ERROR', 'Upload at least one valid audio sample.');
		}
		for (const file of files) {
			if (file.size > MOCK_CLONE_CONSTRAINTS.maxFileSizeBytes) {
				return mockErr(413, 'FILE_TOO_LARGE', `"${file.name}" exceeds the 10 MB limit.`);
			}
		}

		const now = new Date().toISOString();
		const clone: MockCloneInternal = {
			id: `clone_${Date.now().toString(36)}`,
			name,
			description,
			languageCode,
			status: 'processing',
			sampleCount: files.length,
			createdAt: now,
			updatedAt: now,
			pollCount: 0
		};
		db.clones.unshift(clone);
		saveDb(db);
		const { pollCount: _, ...dto } = clone;
		return mockOk(202, dto);
	}

	const cloneMatch = path.match(/^\/voices\/clones\/([^/]+)$/);
	if (cloneMatch) {
		const account = requireActiveAccount(db, ctx.mockSessionHint);
		if (!account) return mockErr(401, 'UNAUTHORIZED', 'Authentication required.');
		const cloneId = decodeURIComponent(cloneMatch[1]);
		const idx = db.clones.findIndex((c) => c.id === cloneId);
		if (idx === -1) return mockErr(404, 'NOT_FOUND', 'Voice clone not found.');

		if (method === 'GET') {
			const clone = db.clones[idx];
			if (clone.status === 'processing' || clone.status === 'queued') {
				clone.pollCount += 1;
				if (clone.pollCount >= 2) {
					clone.status = 'ready';
					clone.voiceId = `voice-${clone.id}`;
					clone.updatedAt = new Date().toISOString();
					if (!db.customVoices.some((v) => v.id === clone.voiceId)) {
						db.customVoices.unshift({
							id: clone.voiceId,
							name: clone.name,
							description: clone.description || 'User cloned voice (demo)',
							primaryLanguage: clone.languageCode,
							languageCodes: [clone.languageCode],
							style: 'Cloned',
							category: 'narration',
							labels: ['Cloned', 'Custom'],
							sampleText: `Hello! This is ${clone.name}, created in mock cloning mode.`,
							isPublic: false,
							isUserOwned: true,
							supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-bangla-natural'],
							demoPitch: 1.02,
							demoRate: 1
						});
					}
					saveDb(db);
				}
			}
			const { pollCount: _, ...dto } = clone;
			return mockOk(200, dto);
		}

		if (method === 'DELETE') {
			const [removed] = db.clones.splice(idx, 1);
			if (removed?.voiceId) {
				db.customVoices = db.customVoices.filter((v) => v.id !== removed.voiceId);
			}
			saveDb(db);
			return mockOk(200, { message: 'Cloned voice deleted.' });
		}
	}

	const voiceMatch = path.match(/^\/voices\/([^/]+)$/);
	if (method === 'GET' && voiceMatch) {
		const found = allVoices(db).find((v) => v.id === decodeURIComponent(voiceMatch[1]));
		if (!found) return mockErr(404, 'NOT_FOUND', 'Voice not found.');
		return mockOk(200, found);
	}

	// ---- BILLING PLANS (public) ----
	if (method === 'GET' && path === '/billing/plans') {
		return mockOk(200, [...MOCK_BILLING_PLANS]);
	}

	// ---- AUTHENTICATED ROUTES BELOW ----
	const account = requireActiveAccount(db, ctx.mockSessionHint);
	if (!account) {
		return mockErr(401, 'UNAUTHORIZED', 'Please sign in to access this resource.');
	}

	// ---- USERS & PREFERENCES ----
	if (method === 'GET' && path === '/users/me') {
		return mockOk(200, account.user);
	}

	if (method === 'PATCH' && path === '/users/me') {
		const payload = parseJsonBody<UpdateProfileInput>(ctx.body);
		if (!payload?.fullName?.trim()) {
			return mockErr(400, 'VALIDATION_ERROR', 'Full name cannot be empty.', [
				{ field: 'fullName', message: 'Full name is required.' }
			]);
		}
		account.user = {
			...account.user,
			fullName: payload.fullName.trim(),
			workspaceName: payload.workspaceName?.trim() || account.user.workspaceName
		};
		saveDb(db);
		return mockOk(200, account.user);
	}

	if (method === 'DELETE' && path === '/users/me') {
		const payload = parseJsonBody<{ confirmationText?: string }>(ctx.body);
		if (payload?.confirmationText?.trim() !== 'DELETE') {
			return mockErr(400, 'VALIDATION_ERROR', 'Type DELETE to confirm account deletion.');
		}
		delete db.accounts[account.user.email.toLowerCase()];
		db.authenticatedEmail = null;
		saveDb(db);
		setBrowserSessionCookie(false);
		return mockOk(200, { message: 'Account deleted.' });
	}

	if (method === 'GET' && path === '/users/me/preferences') {
		return mockOk(200, account.preferences);
	}

	if (method === 'PATCH' && path === '/users/me/preferences') {
		const payload = parseJsonBody<UpdatePreferencesInput>(ctx.body);
		if (!payload) return mockErr(400, 'VALIDATION_ERROR', 'Invalid preferences payload.');
		account.preferences = {
			...account.preferences,
			...payload
		};
		if (payload.onboardingCompleted !== undefined || payload.role !== undefined) {
			account.user = {
				...account.user,
				onboardingCompleted: payload.onboardingCompleted ?? account.user.onboardingCompleted,
				role: payload.role !== undefined ? payload.role : account.user.role
			};
		}
		saveDb(db);
		return mockOk(200, account.preferences);
	}

	// ---- USAGE & CREDITS ----
	if (method === 'GET' && path === '/usage/me') {
		return mockOk(200, db.usage);
	}

	if (method === 'GET' && path === '/usage/history') {
		const typeFilter = qs.get('type');
		const page = Number(qs.get('page') ?? '1');
		const limit = Number(qs.get('limit') ?? '20');
		const items = typeFilter
			? db.usageLedger.filter((entry) => entry.type === typeFilter)
			: db.usageLedger;
		return mockPaginated(items, page, limit);
	}

	if (method === 'GET' && path === '/usage/estimate') {
		const text = qs.get('text') ?? '';
		const chars = text.trim().length;
		return mockOk(200, {
			characterCount: chars,
			estimatedCredits: chars,
			sufficientCredits: db.usage.creditsRemaining >= chars,
			creditsRemaining: db.usage.creditsRemaining
		});
	}

	// ---- TTS GENERATIONS ----
	if (method === 'POST' && path === '/tts/generations') {
		const payload = parseJsonBody<CreateTtsGenerationInput>(ctx.body);
		if (!payload?.text?.trim()) {
			return mockErr(400, 'VALIDATION_ERROR', 'Text is required for speech generation.', [
				{ field: 'text', message: 'Enter text to generate speech.' }
			]);
		}

		const idempotencyKey =
			ctx.headers?.['idempotency-key'] ??
			ctx.headers?.['Idempotency-Key'] ??
			payload.idempotencyKey;

		if (idempotencyKey && db.idempotencyMap[idempotencyKey]) {
			const existing = db.generations[db.idempotencyMap[idempotencyKey]];
			if (existing) {
				const { pollCount: _, ...dto } = existing;
				return mockOk(200, dto);
			}
		}

		const model = MOCK_MODELS.find((m) => m.id === payload.modelId);
		if (!model) return mockErr(404, 'NOT_FOUND', 'Selected model was not found.');
		if (model.status === 'deprecated' || model.status === 'maintenance') {
			return mockErr(409, 'CONFLICT', `${model.name} is currently ${model.status}.`);
		}

		const trimmedText = payload.text.trim();
		if (trimmedText.length > model.maxInputLength) {
			return mockErr(
				400,
				'VALIDATION_ERROR',
				`Text exceeds ${model.maxInputLength} character limit for ${model.name}.`,
				[{ field: 'text', message: `Max length is ${model.maxInputLength} characters.` }]
			);
		}

		const voice = allVoices(db).find((v) => v.id === payload.voiceId);
		if (!voice) return mockErr(404, 'NOT_FOUND', 'Selected voice was not found.');

		const charCost = trimmedText.length;
		if (db.usage.creditsRemaining < charCost) {
			return mockErr(
				402,
				'INSUFFICIENT_CREDITS',
				`Insufficient credits: need ${charCost}, remaining ${db.usage.creditsRemaining}.`
			);
		}

		const now = new Date().toISOString();
		const generationId = `gen_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
		const durationSeconds = Math.max(1, Math.min(6, Math.round(trimmedText.length / 22)));
		const generation: MockGenerationInternal = {
			id: generationId,
			title: payload.title?.trim() || truncateText(trimmedText, 48),
			text: trimmedText,
			voiceId: voice.id,
			voiceName: voice.name,
			modelId: model.id,
			modelName: model.name,
			languageCode: payload.languageCode || voice.primaryLanguage,
			outputFormat: payload.outputFormat || model.defaultOutputFormat,
			status: 'queued',
			estimatedDurationSeconds: durationSeconds,
			projectId: payload.projectId || undefined,
			createdAt: now,
			updatedAt: now,
			pollCount: 0
		};

		db.usage = {
			...db.usage,
			creditsRemaining: db.usage.creditsRemaining - charCost,
			pendingCredits: db.usage.pendingCredits + charCost
		};
		db.generations[generationId] = generation;
		if (idempotencyKey) {
			db.idempotencyMap[idempotencyKey] = generationId;
		}
		saveDb(db);
		const { pollCount: _, ...dto } = generation;
		return mockOk(202, dto);
	}

	const ttsCancelMatch = path.match(/^\/tts\/generations\/([^/]+)\/cancel$/);
	if (method === 'POST' && ttsCancelMatch) {
		const gen = db.generations[decodeURIComponent(ttsCancelMatch[1])];
		if (!gen) return mockErr(404, 'NOT_FOUND', 'Generation not found.');
		if (gen.status === 'completed' || gen.status === 'failed' || gen.status === 'cancelled') {
			return mockErr(409, 'CONFLICT', `Cannot cancel generation with status "${gen.status}".`);
		}
		const refund = gen.text.length;
		gen.status = 'cancelled';
		gen.updatedAt = new Date().toISOString();
		db.usage = {
			...db.usage,
			creditsRemaining: db.usage.creditsRemaining + refund,
			pendingCredits: Math.max(0, db.usage.pendingCredits - refund)
		};
		db.usageLedger.unshift({
			id: `led_${Date.now().toString(36)}`,
			type: 'refund',
			status: 'refunded',
			creditsDelta: refund,
			characters: refund,
			description: `Cancelled generation "${gen.title ?? gen.id}"`,
			generationId: gen.id,
			createdAt: gen.updatedAt
		});
		saveDb(db);
		const { pollCount: _, ...dto } = gen;
		return mockOk(200, dto);
	}

	const ttsAudioMatch = path.match(/^\/tts\/generations\/([^/]+)\/audio$/);
	if (method === 'GET' && ttsAudioMatch) {
		const gen = db.generations[decodeURIComponent(ttsAudioMatch[1])];
		if (!gen) return mockErr(404, 'NOT_FOUND', 'Generation not found.');
		if (gen.status !== 'completed' || !gen.audio) {
			return mockErr(409, 'CONFLICT', 'Audio is not ready yet.');
		}
		return mockOk(200, gen.audio);
	}

	const ttsStatusMatch = path.match(/^\/tts\/generations\/([^/]+)$/);
	if (method === 'GET' && ttsStatusMatch) {
		const gen = db.generations[decodeURIComponent(ttsStatusMatch[1])];
		if (!gen) return mockErr(404, 'NOT_FOUND', 'Generation not found.');

		if (gen.status === 'queued' || gen.status === 'processing') {
			gen.pollCount += 1;
			if (gen.pollCount === 1) {
				gen.status = 'processing';
				gen.updatedAt = new Date().toISOString();
			} else if (gen.pollCount >= 2) {
				const now = new Date().toISOString();
				const durationSeconds = gen.estimatedDurationSeconds ?? 2;
				const wav = createMockToneWavDataUri(durationSeconds, 350);
				const charCost = gen.text.length;
				gen.status = 'completed';
				gen.completedAt = now;
				gen.updatedAt = now;
				gen.audio = {
					url: wav,
					mimeType: 'audio/wav',
					durationSeconds,
					filename: sanitizeFilename(gen.title || gen.voiceName, 'wav')
				};
				gen.usage = {
					characters: charCost,
					creditsCharged: charCost,
					settled: true
				};
				db.usage = {
					...db.usage,
					creditsUsed: db.usage.creditsUsed + charCost,
					charactersUsedThisMonth: db.usage.charactersUsedThisMonth + charCost,
					pendingCredits: Math.max(0, db.usage.pendingCredits - charCost)
				};
				db.usageLedger.unshift({
					id: `led_${Date.now().toString(36)}`,
					type: 'tts_generation',
					status: 'settled',
					creditsDelta: -charCost,
					characters: charCost,
					description: `Generated "${gen.title ?? gen.id}" with ${gen.voiceName}`,
					generationId: gen.id,
					createdAt: now
				});
				const linkedProject = gen.projectId
					? db.projects.find((p) => p.id === gen.projectId)
					: undefined;
				if (linkedProject) {
					linkedProject.generationCount += 1;
					linkedProject.totalDurationSeconds += durationSeconds;
					linkedProject.updatedAt = now;
				}
				db.history.unshift({
					id: `hist_${gen.id}`,
					generationId: gen.id,
					title: gen.title || truncateText(gen.text, 48),
					textPreview: truncateText(gen.text, 120),
					fullText: gen.text,
					voiceId: gen.voiceId,
					voiceName: gen.voiceName,
					modelId: gen.modelId,
					modelName: gen.modelName,
					languageCode: gen.languageCode,
					status: 'completed',
					outputFormat: 'wav',
					durationSeconds,
					audioUrl: wav,
					canDownload: true,
					projectId: linkedProject?.id,
					projectTitle: linkedProject?.title,
					creditsCharged: charCost,
					createdAt: now
				});
			}
			saveDb(db);
		}
		const { pollCount: _, ...dto } = gen;
		return mockOk(200, dto);
	}

	// ---- PROJECTS ----
	if (method === 'GET' && path === '/projects') {
		const q = (qs.get('q') ?? '').trim().toLowerCase();
		const sort = qs.get('sort') ?? 'updated_desc';
		const page = Number(qs.get('page') ?? '1');
		const limit = Number(qs.get('limit') ?? '12');

		let items = db.projects.filter((p) => {
			if (!q) return true;
			return `${p.title} ${p.description} ${p.defaultVoiceName ?? ''}`.toLowerCase().includes(q);
		});

		items = [...items].sort((a, b) => {
			if (sort === 'title_asc') return a.title.localeCompare(b.title);
			if (sort === 'updated_asc') return Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
			return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
		});

		return mockPaginated(items, page, limit);
	}

	if (method === 'POST' && path === '/projects') {
		const payload = parseJsonBody<CreateProjectInput>(ctx.body);
		const title = payload?.title?.trim() ?? '';
		if (!title) {
			return mockErr(400, 'VALIDATION_ERROR', 'Project title is required.', [
				{ field: 'title', message: 'Project title is required.' }
			]);
		}
		if (db.projects.some((p) => p.title.toLowerCase() === title.toLowerCase())) {
			return mockErr(409, 'CONFLICT', 'A project with this title already exists.', [
				{ field: 'title', message: 'Choose a unique project title.' }
			]);
		}
		const voice = payload?.defaultVoiceId
			? allVoices(db).find((v) => v.id === payload.defaultVoiceId)
			: undefined;
		const now = new Date().toISOString();
		const created: Project = {
			id: `proj_${Date.now().toString(36)}`,
			title,
			description: payload?.description?.trim() ?? '',
			defaultVoiceId: voice?.id,
			defaultVoiceName: voice?.name,
			defaultLanguageCode: payload?.defaultLanguageCode ?? voice?.primaryLanguage,
			tone: payload?.tone ?? 'tone-1',
			generationCount: 0,
			totalDurationSeconds: 0,
			createdAt: now,
			updatedAt: now
		};
		db.projects.unshift(created);
		saveDb(db);
		return mockOk(201, created);
	}

	const projectGensMatch = path.match(/^\/projects\/([^/]+)\/generations$/);
	if (method === 'GET' && projectGensMatch) {
		const projectId = decodeURIComponent(projectGensMatch[1]);
		if (!db.projects.some((p) => p.id === projectId)) {
			return mockErr(404, 'NOT_FOUND', 'Project not found.');
		}
		const page = Number(qs.get('page') ?? '1');
		const limit = Number(qs.get('limit') ?? '20');
		const items = db.history.filter((h) => h.projectId === projectId);
		return mockPaginated(items, page, limit);
	}

	const projectMatch = path.match(/^\/projects\/([^/]+)$/);
	if (projectMatch) {
		const projectId = decodeURIComponent(projectMatch[1]);
		const idx = db.projects.findIndex((p) => p.id === projectId);
		if (idx === -1) return mockErr(404, 'NOT_FOUND', 'Project not found.');

		if (method === 'GET') {
			return mockOk(200, db.projects[idx]);
		}
		if (method === 'PATCH') {
			const payload = parseJsonBody<UpdateProjectInput>(ctx.body);
			if (!payload) return mockErr(400, 'VALIDATION_ERROR', 'Invalid update payload.');
			const nextTitle = payload.title?.trim();
			if (payload.title !== undefined && !nextTitle) {
				return mockErr(400, 'VALIDATION_ERROR', 'Project title cannot be empty.', [
					{ field: 'title', message: 'Project title is required.' }
				]);
			}
			if (
				nextTitle &&
				db.projects.some(
					(p, i) => i !== idx && p.title.toLowerCase() === nextTitle.toLowerCase()
				)
			) {
				return mockErr(409, 'CONFLICT', 'A project with this title already exists.', [
					{ field: 'title', message: 'Choose a unique project title.' }
				]);
			}
			const updated: Project = {
				...db.projects[idx],
				title: nextTitle ?? db.projects[idx].title,
				description:
					payload.description !== undefined
						? payload.description.trim()
						: db.projects[idx].description,
				tone: payload.tone ?? db.projects[idx].tone,
				updatedAt: new Date().toISOString()
			};
			db.projects[idx] = updated;
			saveDb(db);
			return mockOk(200, updated);
		}
		if (method === 'DELETE') {
			db.projects.splice(idx, 1);
			db.history = db.history.map((item) =>
				item.projectId === projectId
					? { ...item, projectId: undefined, projectTitle: undefined }
					: item
			);
			saveDb(db);
			return mockOk(200, { message: 'Project deleted.' });
		}
	}

	// ---- HISTORY ----
	if (method === 'GET' && path === '/history') {
		const q = (qs.get('q') ?? '').trim().toLowerCase();
		const voiceId = qs.get('voiceId') ?? '';
		const projectId = qs.get('projectId') ?? '';
		const status = qs.get('status') ?? '';
		const from = qs.get('from') ?? '';
		const to = qs.get('to') ?? '';
		const sort = qs.get('sort') ?? 'created_desc';
		const page = Number(qs.get('page') ?? '1');
		const limit = Number(qs.get('limit') ?? '10');

		let items = db.history.filter((item) => {
			if (voiceId && item.voiceId !== voiceId) return false;
			if (projectId && item.projectId !== projectId) return false;
			if (status && status !== 'all' && item.status !== status) return false;
			if (from) {
				const fromMs = Date.parse(from);
				if (!Number.isNaN(fromMs) && Date.parse(item.createdAt) < fromMs) return false;
			}
			if (to) {
				const toMs = Date.parse(to);
				if (!Number.isNaN(toMs) && Date.parse(item.createdAt) > toMs) return false;
			}
			if (q) {
				const hay = `${item.title} ${item.fullText} ${item.voiceName} ${item.modelName}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});

		items = [...items].sort((a, b) =>
			sort === 'created_asc'
				? Date.parse(a.createdAt) - Date.parse(b.createdAt)
				: Date.parse(b.createdAt) - Date.parse(a.createdAt)
		);

		return mockPaginated(items, page, limit);
	}

	const historyMatch = path.match(/^\/history\/([^/]+)$/);
	if (historyMatch) {
		const idOrGenId = decodeURIComponent(historyMatch[1]);
		const idx = db.history.findIndex(
			(h) => h.id === idOrGenId || h.generationId === idOrGenId
		);
		if (idx === -1) return mockErr(404, 'NOT_FOUND', 'History record not found.');

		if (method === 'GET') {
			return mockOk(200, db.history[idx]);
		}
		if (method === 'DELETE') {
			db.history.splice(idx, 1);
			saveDb(db);
			return mockOk(200, { message: 'History record removed.' });
		}
	}

	// ---- BILLING (explicitly non-simulated) ----
	if (method === 'GET' && path === '/billing/subscription') {
		return mockOk(200, MOCK_SUBSCRIPTION);
	}

	if (method === 'GET' && path === '/billing/invoices') {
		return mockOk(200, []);
	}

	if (
		method === 'POST' &&
		(path === '/billing/checkout-session' || path === '/billing/portal-session')
	) {
		return mockErr(
			503,
			'SERVER_ERROR',
			'Billing checkout is not connected yet. Payment provider integration is pending on the backend.'
		);
	}

	return mockErr(404, 'NOT_FOUND', `No mock route for ${method} ${path}.`);
}
