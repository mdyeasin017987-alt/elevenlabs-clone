import type { AuthUser } from '#lib/types/auth';
import type { BillingPlan, BillingSubscription } from '#lib/types/billing';
import type { HistoryItem } from '#lib/types/history';
import type { Project } from '#lib/types/project';
import type { UsageLedgerEntry, UsageSummary } from '#lib/types/usage';
import type { UserPreferences } from '#lib/types/user';
import type { VoiceClone } from '#lib/types/voice';
import { createMockToneWavDataUri } from '#lib/utils/audio';

export const MOCK_DEMO_CREDENTIALS = {
	email: 'demo@vocalis.ai',
	password: 'Password123!'
} as const;

export const createInitialMockUser = (): AuthUser => ({
	id: 'usr_demo_01',
	email: MOCK_DEMO_CREDENTIALS.email,
	fullName: 'Ariyan Rahman',
	workspaceName: 'Vocalis Demo Workspace',
	emailVerified: true,
	onboardingCompleted: true,
	role: 'creator',
	createdAt: '2026-10-15T08:00:00.000Z'
});

export const createInitialMockPreferences = (): UserPreferences => ({
	language: 'bn-BD',
	themeMode: 'system',
	palette: 'ink',
	marketingUpdates: true,
	role: 'creator',
	purposes: ['tts', 'content'],
	otherPurposeNote: '',
	referralSource: 'YouTube',
	onboardingCompleted: true,
	onboardingSkipped: false
});

export const createInitialMockUsage = (): UsageSummary => ({
	planId: 'starter',
	planName: 'Starter (Demo)',
	creditsRemaining: 8420,
	creditsUsed: 1580,
	creditsLimit: 10000,
	charactersUsedThisMonth: 1580,
	charactersLimit: 10000,
	pendingCredits: 0,
	resetAt: '2027-01-01T00:00:00.000Z',
	resetTimezone: 'UTC'
});

export const createInitialMockProjects = (): Project[] => [
	{
		id: 'proj_01',
		title: 'বাংলা ভয়েস টেস্ট',
		description: 'Bangla narration clips for introductory onboarding episodes.',
		defaultVoiceId: 'voice-ayesha',
		defaultVoiceName: 'Ayesha',
		defaultLanguageCode: 'bn-BD',
		tone: 'tone-1',
		generationCount: 2,
		totalDurationSeconds: 18,
		createdAt: '2026-12-03T10:15:00.000Z',
		updatedAt: '2026-12-05T08:40:00.000Z'
	},
	{
		id: 'proj_02',
		title: 'Product Launch Voiceover',
		description: 'English commercial scripts for product feature walkthroughs.',
		defaultVoiceId: 'voice-adam',
		defaultVoiceName: 'Adam',
		defaultLanguageCode: 'en-US',
		tone: 'tone-2',
		generationCount: 1,
		totalDurationSeconds: 42,
		createdAt: '2026-12-01T14:00:00.000Z',
		updatedAt: '2026-12-05T07:30:00.000Z'
	},
	{
		id: 'proj_03',
		title: 'Podcast Intro Series',
		description: 'Bilingual intro stingers and sponsor reads.',
		defaultVoiceId: 'voice-sofia',
		defaultVoiceName: 'Sofia',
		defaultLanguageCode: 'en-US',
		tone: 'tone-4',
		generationCount: 2,
		totalDurationSeconds: 66,
		createdAt: '2026-11-28T09:20:00.000Z',
		updatedAt: '2026-12-04T19:10:00.000Z'
	}
];

export const createInitialMockHistory = (): HistoryItem[] => {
	const wav = createMockToneWavDataUri(2, 340);
	return [
		{
			id: 'hist_01',
			generationId: 'gen_01',
			title: 'বাংলা ভয়েস টেস্ট',
			textPreview: 'আজকের দিনটি সুন্দর হোক। আসুন নতুন কিছু তৈরি করি।',
			fullText: 'আজকের দিনটি সুন্দর হোক। আসুন নতুন কিছু তৈরি করি।',
			voiceId: 'voice-ayesha',
			voiceName: 'Ayesha',
			modelId: 'vocalis-bangla-natural',
			modelName: 'Vocalis Bangla Natural',
			languageCode: 'bn-BD',
			status: 'completed',
			outputFormat: 'wav',
			durationSeconds: 2,
			audioUrl: wav,
			canDownload: true,
			projectId: 'proj_01',
			projectTitle: 'বাংলা ভয়েস টেস্ট',
			creditsCharged: 52,
			createdAt: '2026-12-05T08:52:00.000Z'
		},
		{
			id: 'hist_02',
			generationId: 'gen_02',
			title: 'Product Demo Intro',
			textPreview: 'Meet the next generation of thoughtful Bangla and English audio experiences.',
			fullText: 'Meet the next generation of thoughtful Bangla and English audio experiences.',
			voiceId: 'voice-adam',
			voiceName: 'Adam',
			modelId: 'vocalis-v3-multilingual',
			modelName: 'Vocalis v3 (Multilingual)',
			languageCode: 'en-US',
			status: 'completed',
			outputFormat: 'wav',
			durationSeconds: 3,
			audioUrl: wav,
			canDownload: true,
			projectId: 'proj_02',
			projectTitle: 'Product Launch Voiceover',
			creditsCharged: 78,
			createdAt: '2026-12-05T07:45:00.000Z'
		},
		{
			id: 'hist_03',
			generationId: 'gen_03',
			title: 'Podcast Cold Open',
			textPreview: 'Your story, brought naturally to life across languages.',
			fullText: 'Your story, brought naturally to life across languages.',
			voiceId: 'voice-sofia',
			voiceName: 'Sofia',
			modelId: 'vocalis-v3-multilingual',
			modelName: 'Vocalis v3 (Multilingual)',
			languageCode: 'en-US',
			status: 'completed',
			outputFormat: 'wav',
			durationSeconds: 2,
			audioUrl: wav,
			canDownload: true,
			projectId: 'proj_03',
			projectTitle: 'Podcast Intro Series',
			creditsCharged: 56,
			createdAt: '2026-12-04T19:00:00.000Z'
		},
		{
			id: 'hist_04',
			generationId: 'gen_04',
			title: 'শুভ সকাল বার্তা',
			textPreview: 'শুভ সকাল! আজ আপনার দিনটি ভালো কাটুক।',
			fullText: 'শুভ সকাল! আজ আপনার দিনটি ভালো কাটুক।',
			voiceId: 'voice-rahim',
			voiceName: 'Rahim',
			modelId: 'vocalis-bangla-natural',
			modelName: 'Vocalis Bangla Natural',
			languageCode: 'bn-BD',
			status: 'completed',
			outputFormat: 'wav',
			durationSeconds: 2,
			audioUrl: wav,
			canDownload: true,
			projectId: 'proj_01',
			projectTitle: 'বাংলা ভয়েস টেস্ট',
			creditsCharged: 38,
			createdAt: '2026-12-03T09:15:00.000Z'
		}
	];
};

export const createInitialMockUsageLedger = (): UsageLedgerEntry[] => [
	{
		id: 'led_01',
		type: 'tts_generation',
		status: 'settled',
		creditsDelta: -52,
		characters: 52,
		description: 'Generated "বাংলা ভয়েস টেস্ট" with Ayesha',
		generationId: 'gen_01',
		createdAt: '2026-12-05T08:52:00.000Z'
	},
	{
		id: 'led_02',
		type: 'tts_generation',
		status: 'settled',
		creditsDelta: -78,
		characters: 78,
		description: 'Generated "Product Demo Intro" with Adam',
		generationId: 'gen_02',
		createdAt: '2026-12-05T07:45:00.000Z'
	},
	{
		id: 'led_03',
		type: 'grant',
		status: 'settled',
		creditsDelta: 10000,
		characters: 0,
		description: 'Monthly demo workspace credit allocation',
		createdAt: '2026-12-01T00:00:00.000Z'
	}
];

export const createInitialMockClones = (): VoiceClone[] => [
	{
		id: 'clone_demo_01',
		name: 'Studio Narrator Sample',
		description: 'Clean room microphone sample for Bangla & English narration.',
		languageCode: 'bn-BD',
		status: 'ready',
		sampleCount: 2,
		voiceId: 'voice-clone-demo-01',
		createdAt: '2026-12-02T11:30:00.000Z',
		updatedAt: '2026-12-02T11:32:00.000Z'
	}
];

export const MOCK_BILLING_PLANS: readonly BillingPlan[] = [
	{
		id: 'free',
		name: 'Free',
		description: 'Explore Bangla and English voices with monthly starter credits.',
		priceMonthlyUsdCents: 0,
		includedCreditsPerMonth: 10000,
		features: ['10,000 credits / month', 'Standard voice library', 'MP3 downloads'],
		available: false
	},
	{
		id: 'creator',
		name: 'Creator',
		description: 'Higher monthly limits, WAV exports, and instant voice cloning.',
		priceMonthlyUsdCents: 1900,
		includedCreditsPerMonth: 100000,
		features: ['100,000 credits / month', 'Instant voice cloning', 'Commercial usage license'],
		available: false
	},
	{
		id: 'pro',
		name: 'Pro',
		description: 'Production scale synthesis with priority queue access.',
		priceMonthlyUsdCents: 7900,
		includedCreditsPerMonth: 500000,
		features: ['500,000 credits / month', 'Priority TTS queue', 'Team workspace seats'],
		available: false
	}
];

export const MOCK_SUBSCRIPTION: BillingSubscription = {
	planId: 'free',
	planName: 'Free',
	status: 'free',
	cancelAtPeriodEnd: false,
	billingEnabled: false
};
