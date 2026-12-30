import {
	AudioLines,
	BookOpen,
	Building2,
	Clapperboard,
	Code2,
	Globe,
	GraduationCap,
	Mic,
	MoreHorizontal,
	Plug,
	User,
	Video
} from '@lucide/svelte';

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

export type OnboardingData = {
	firstName: string;
	source: string;
	role: RoleId | '';
	purposes: PurposeId[];
	otherPurposeNote: string;
	language: string;
	updates: boolean;
	completed: boolean;
	skipped: boolean;
};

export const ROLES = [
	{
		id: 'personal',
		title: 'Personal use',
		subtitle: 'Just for myself',
		icon: User
	},
	{
		id: 'creator',
		title: 'Creator',
		subtitle: 'YouTuber, content creator',
		icon: Clapperboard
	},
	{
		id: 'developer',
		title: 'Developer / Engineer',
		subtitle: 'Build with TalkingBirds',
		icon: Code2
	},
	{
		id: 'business',
		title: 'Business',
		subtitle: 'For my business',
		icon: Building2
	},
	{
		id: 'voice-artist',
		title: 'Voice artist',
		subtitle: 'Create professional voice',
		icon: Mic
	},
	{
		id: 'education',
		title: 'Education',
		subtitle: 'For learning & teaching',
		icon: GraduationCap
	},
	{
		id: 'other',
		title: 'Other',
		subtitle: 'Something else',
		icon: MoreHorizontal
	}
] as const;

export const PURPOSES = [
	{
		id: 'tts',
		title: 'Text to Speech',
		subtitle: 'Convert text to speech',
		icon: AudioLines,
		href: '/studio',
		cta: 'Open Speech Studio'
	},
	{
		id: 'cloning',
		title: 'Voice Cloning',
		subtitle: 'Clone any voice',
		icon: Mic,
		href: '/cloning',
		cta: 'Try Voice Cloning'
	},
	{
		id: 'audiobook',
		title: 'Audiobook',
		subtitle: 'Create audiobooks',
		icon: BookOpen,
		href: '/studio',
		cta: 'Create Audiobook Audio'
	},
	{
		id: 'content',
		title: 'YouTube / Content',
		subtitle: 'For videos & content',
		icon: Video,
		href: '/studio',
		cta: 'Create Voiceover'
	},
	{
		id: 'dubbing',
		title: 'Dubbing',
		subtitle: 'Dub in any language',
		icon: Globe,
		href: '/voices',
		cta: 'Explore Voices'
	},
	{
		id: 'api',
		title: 'API Integration',
		subtitle: 'Use in your product',
		icon: Plug,
		href: '/models',
		cta: 'Explore Models'
	},
	{
		id: 'other',
		title: 'Other',
		subtitle: 'Tell us more (optional)',
		icon: MoreHorizontal,
		href: '/studio',
		cta: 'Open Speech Studio'
	}
] as const;

export const REFERRAL_SOURCES = [
	'Google search',
	'YouTube',
	'Social media',
	'Friend or colleague',
	'Blog or article',
	'AI directory',
	'Other'
] as const;

export const ONBOARDING_LANGUAGES = [
	{ value: 'en-US', label: 'English (US)' },
	{ value: 'bn-BD', label: 'Bangla (বাংলা)' },
	{ value: 'hi-IN', label: 'Hindi (हिन्दी)' },
	{ value: 'es-ES', label: 'Spanish (Español)' },
	{ value: 'fr-FR', label: 'French (Français)' },
	{ value: 'ar-SA', label: 'Arabic (العربية)' },
	{ value: 'pt-BR', label: 'Portuguese (Português)' },
	{ value: 'ja-JP', label: 'Japanese (日本語)' }
] as const;

const DATA_KEY = 'dohnilabs-onboarding';
const COMPLETE_KEY = 'dohnilabs-onboarding-complete';

const defaultState = (): OnboardingData => ({
	firstName: '',
	source: '',
	role: '',
	purposes: [],
	otherPurposeNote: '',
	language: 'en-US',
	updates: true,
	completed: false,
	skipped: false
});

export const onboardingState = $state<OnboardingData>(defaultState());

export function loadOnboarding(): void {
	try {
		const raw = localStorage.getItem(DATA_KEY);
		const complete = localStorage.getItem(COMPLETE_KEY) === 'true';
		if (raw) {
			const parsed = JSON.parse(raw) as Partial<OnboardingData>;
			onboardingState.firstName = typeof parsed.firstName === 'string' ? parsed.firstName : '';
			onboardingState.source = typeof parsed.source === 'string' ? parsed.source : '';
			onboardingState.role = typeof parsed.role === 'string' ? (parsed.role as RoleId | '') : '';
			onboardingState.purposes = Array.isArray(parsed.purposes) ? (parsed.purposes as PurposeId[]) : [];
			onboardingState.otherPurposeNote =
				typeof parsed.otherPurposeNote === 'string' ? parsed.otherPurposeNote : '';
			onboardingState.language = typeof parsed.language === 'string' ? parsed.language : 'en-US';
			onboardingState.updates = typeof parsed.updates === 'boolean' ? parsed.updates : true;
			onboardingState.skipped = Boolean(parsed.skipped);
		}
		onboardingState.completed = complete || Boolean(onboardingState.completed);
	} catch {
		// Private browsing or blocked storage; keep in-memory defaults.
	}
}

export function saveOnboarding(data: Partial<OnboardingData>): void {
	Object.assign(onboardingState, data);
	try {
		localStorage.setItem(DATA_KEY, JSON.stringify({ ...onboardingState }));
		if (onboardingState.completed) {
			localStorage.setItem(COMPLETE_KEY, 'true');
		}
	} catch {
		// Safe fallback when storage is unavailable.
	}
}

export function prefillOnboardingName(fullName: string): void {
	const first = fullName.trim().split(/\s+/)[0] ?? '';
	if (!first) return;
	saveOnboarding({ firstName: first });
}

export function skipOnboarding(): void {
	saveOnboarding({ completed: true, skipped: true });
}

export function resetOnboarding(): void {
	Object.assign(onboardingState, defaultState());
	try {
		localStorage.removeItem(DATA_KEY);
		localStorage.removeItem(COMPLETE_KEY);
	} catch {
		// Ignore storage errors.
	}
}

/** Clears saved onboarding data when a different user signs in on this browser. */
export function claimOnboarding(userId: string): void {
	try {
		const owner = localStorage.getItem('dohnilabs-onboarding-owner');
		if (owner && owner !== userId) resetOnboarding();
		localStorage.setItem('dohnilabs-onboarding-owner', userId);
	} catch {
		// Ignore storage errors.
	}
}

export function roleLabel(role: RoleId | ''): string {
	return ROLES.find((item) => item.id === role)?.title ?? 'Personal';
}

export function purposeLabel(purpose: PurposeId): string {
	return PURPOSES.find((item) => item.id === purpose)?.title ?? purpose;
}

export function languageLabel(code: string): string {
	return ONBOARDING_LANGUAGES.find((item) => item.value === code)?.label ?? 'English (US)';
}

export function recommendedAction(purposes: PurposeId[]): { href: string; cta: string } {
	const first = purposes[0];
	const match = PURPOSES.find((item) => item.id === first);
	return match ? { href: match.href, cta: match.cta } : { href: '/studio', cta: 'Open Speech Studio' };
}
