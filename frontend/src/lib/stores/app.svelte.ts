import type { AuthUser } from '#lib/types/auth';
import type { UsageSummary } from '#lib/types/usage';
import type { UserPreferences } from '#lib/types/user';
import { getContext, setContext } from 'svelte';

export interface AppStoreInit {
	readonly user: AuthUser | null;
	readonly preferences: UserPreferences | null;
	readonly usage: UsageSummary | null;
	readonly isMockMode: boolean;
	readonly apiBaseUrl: string;
	readonly configError?: string;
	readonly sessionResolved: boolean;
}

const DEFAULT_PREFERENCES: UserPreferences = {
	language: 'bn-BD',
	themeMode: 'system',
	palette: 'ink',
	marketingUpdates: true,
	role: '',
	purposes: [],
	otherPurposeNote: '',
	referralSource: '',
	onboardingCompleted: false,
	onboardingSkipped: false
};

export class AppStore {
	user = $state<AuthUser | null>(null);
	preferences = $state<UserPreferences>(DEFAULT_PREFERENCES);
	usage = $state<UsageSummary | null>(null);
	isMockMode = $state(false);
	apiBaseUrl = $state('');
	configError = $state<string | undefined>(undefined);
	sessionResolved = $state(false);

	// Ephemeral UI selection state scoped to this component tree (never SSR-global).
	selectedVoiceId = $state('voice-ayesha');
	selectedModelId = $state('vocalis-v3-multilingual');
	historyVersion = $state(0);

	constructor(init: AppStoreInit) {
		this.hydrate(init);
	}

	hydrate(init: AppStoreInit): void {
		this.user = init.user;
		this.preferences = init.preferences ?? DEFAULT_PREFERENCES;
		this.usage = init.usage;
		this.isMockMode = init.isMockMode;
		this.apiBaseUrl = init.apiBaseUrl;
		this.configError = init.configError;
		this.sessionResolved = init.sessionResolved;
	}

	setUser(user: AuthUser | null): void {
		this.user = user;
		this.sessionResolved = true;
	}

	setPreferences(preferences: UserPreferences): void {
		this.preferences = preferences;
	}

	setUsage(usage: UsageSummary | null): void {
		this.usage = usage;
	}

	clearSession(): void {
		this.user = null;
		this.usage = null;
		this.preferences = DEFAULT_PREFERENCES;
		this.sessionResolved = true;
	}

	bumpHistoryVersion(): void {
		this.historyVersion += 1;
	}
}

const APP_STORE_KEY = Symbol('vocalis-app-store');

export function createAppStore(init: AppStoreInit): AppStore {
	return new AppStore(init);
}

export function setAppStore(store: AppStore): AppStore {
	return setContext(APP_STORE_KEY, store);
}

export function useAppStore(): AppStore {
	const store = getContext<AppStore | undefined>(APP_STORE_KEY);
	if (!store) {
		throw new Error('AppStore context is not initialized in the root layout.');
	}
	return store;
}
