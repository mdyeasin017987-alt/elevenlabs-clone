export type RoleId =
	| 'personal'
	| 'creator'
	| 'developer'
	| 'business'
	| 'voice-artist'
	| 'education'
	| 'other';

export type PurposeId =
	| 'tts'
	| 'cloning'
	| 'audiobook'
	| 'content'
	| 'dubbing'
	| 'api'
	| 'other';

export type PaletteId = 'ink' | 'blue' | 'violet' | 'emerald' | 'rose';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface UserPreferences {
	readonly language: string;
	readonly themeMode: ThemeMode;
	readonly palette: PaletteId;
	readonly marketingUpdates: boolean;
	readonly role?: RoleId | '';
	readonly purposes: readonly PurposeId[];
	readonly otherPurposeNote: string;
	readonly referralSource?: string;
	readonly onboardingCompleted: boolean;
	readonly onboardingSkipped: boolean;
}

export interface UpdateProfileInput {
	readonly fullName: string;
	readonly workspaceName?: string;
}

export interface UpdatePreferencesInput {
	readonly language?: string;
	readonly themeMode?: ThemeMode;
	readonly palette?: PaletteId;
	readonly marketingUpdates?: boolean;
	readonly role?: RoleId | '';
	readonly purposes?: readonly PurposeId[];
	readonly otherPurposeNote?: string;
	readonly referralSource?: string;
	readonly onboardingCompleted?: boolean;
	readonly onboardingSkipped?: boolean;
}

export interface DeleteAccountInput {
	readonly confirmationText: string;
	readonly password?: string;
}
