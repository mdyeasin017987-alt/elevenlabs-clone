import type { TtsModel } from '#lib/types/tts';
import type { Voice, VoiceCategory, VoiceCloneConstraints } from '#lib/types/voice';

export const MOCK_MODELS: readonly TtsModel[] = [
	{
		id: 'vocalis-v3-multilingual',
		name: 'TalkingBirds v3 (Multilingual)',
		shortCode: 'v3',
		description:
			'Expressive multilingual synthesis tuned for Bangla, English, and cross-lingual narration with fine emotion control.',
		isNew: true,
		status: 'available',
		tags: ['Multilingual', 'Higher Quality', 'More Expressive'],
		supportedLanguages: ['bn-BD', 'en-US', 'en-GB', 'hi-IN', 'es-ES', 'fr-FR'],
		maxInputLength: 5000,
		supportedOutputFormats: ['mp3', 'wav', 'ogg'],
		defaultOutputFormat: 'mp3',
		capabilities: {
			speed: true,
			pitch: false,
			stability: true,
			similarity: true,
			style: true,
			speakerBoost: true,
			supportsCancel: true
		},
		supportsCustomVoices: true
	},
	{
		id: 'vocalis-flash-v2',
		name: 'TalkingBirds Flash',
		shortCode: 'Fl',
		description:
			'Low-latency speech model built for real-time previews, conversational agents, and rapid prototyping.',
		isNew: false,
		status: 'available',
		tags: ['Fast', 'Multilingual'],
		supportedLanguages: ['bn-BD', 'en-US', 'en-GB', 'hi-IN', 'es-ES'],
		maxInputLength: 2500,
		supportedOutputFormats: ['mp3', 'wav'],
		defaultOutputFormat: 'mp3',
		capabilities: {
			speed: true,
			pitch: true,
			stability: true,
			similarity: false,
			style: false,
			speakerBoost: false,
			supportsCancel: true
		},
		supportsCustomVoices: false
	},
	{
		id: 'vocalis-bangla-natural',
		name: 'TalkingBirds Bangla Natural',
		shortCode: 'বা',
		description:
			'Dedicated acoustic model optimized for natural Bangladeshi Bangla prosody, cadence, and mixed Bangla-English phrasing.',
		isNew: false,
		status: 'available',
		tags: ['Bangla', 'Natural'],
		supportedLanguages: ['bn-BD', 'en-US'],
		maxInputLength: 3000,
		supportedOutputFormats: ['mp3', 'wav', 'ogg'],
		defaultOutputFormat: 'mp3',
		capabilities: {
			speed: true,
			pitch: true,
			stability: true,
			similarity: true,
			style: false,
			speakerBoost: true,
			supportsCancel: true
		},
		supportsCustomVoices: true
	},
	{
		id: 'vocalis-legacy-v1',
		name: 'TalkingBirds Classic v1',
		shortCode: 'v1',
		description: 'Legacy synthesis engine scheduled for retirement.',
		isNew: false,
		status: 'deprecated',
		tags: ['Deprecated'],
		supportedLanguages: ['en-US'],
		maxInputLength: 1000,
		supportedOutputFormats: ['mp3'],
		defaultOutputFormat: 'mp3',
		capabilities: {
			speed: true,
			pitch: false,
			stability: false,
			similarity: false,
			style: false,
			speakerBoost: false,
			supportsCancel: false
		},
		supportsCustomVoices: false
	}
];

export const MOCK_VOICE_CATEGORIES: readonly VoiceCategory[] = [
	{ id: 'all', label: 'All Voices' },
	{ id: 'narration', label: 'Narration' },
	{ id: 'conversational', label: 'Conversational' },
	{ id: 'broadcast', label: 'Broadcast' },
	{ id: 'storytelling', label: 'Storytelling' }
];

export const MOCK_VOICES: readonly Voice[] = [
	{
		id: 'voice-ayesha',
		name: 'Ayesha',
		description: 'Warm, articulate Bangladeshi Bangla narrator suited for audiobooks and explainers.',
		primaryLanguage: 'bn-BD',
		languageCodes: ['bn-BD', 'en-US'],
		style: 'Natural',
		gender: 'Female',
		category: 'narration',
		labels: ['Bangla', 'Warm', 'Narration'],
		sampleText: 'আসুন, আপনার গল্পটা শুরু করা যাক। আজকের দিনটি নতুন সম্ভাবনার।',
		isPublic: true,
		isUserOwned: false,
		supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-bangla-natural', 'vocalis-flash-v2'],
		usesLabel: '640K uses',
		demoPitch: 1.15,
		demoRate: 1
	},
	{
		id: 'voice-rahim',
		name: 'Rahim',
		description: 'Balanced, clear Bangla voice ideal for news briefs and educational courses.',
		primaryLanguage: 'bn-BD',
		languageCodes: ['bn-BD', 'en-US'],
		style: 'Natural',
		gender: 'Male',
		category: 'broadcast',
		labels: ['Bangla', 'Clear', 'Education'],
		sampleText: 'প্রতিটি নতুন দিন নিয়ে আসে নতুন সম্ভাবনা ও শেখার সুযোগ।',
		isPublic: true,
		isUserOwned: false,
		supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-bangla-natural', 'vocalis-flash-v2'],
		demoPitch: 0.85,
		demoRate: 1
	},
	{
		id: 'voice-sadia',
		name: 'Sadia',
		description: 'Expressive Bangla storyteller with dynamic emotional inflection.',
		primaryLanguage: 'bn-BD',
		languageCodes: ['bn-BD'],
		style: 'Expressive',
		gender: 'Female',
		category: 'storytelling',
		labels: ['Bangla', 'Expressive', 'Fiction'],
		sampleText: 'এই মুহূর্তটিকে মনে রাখুন, কারণ এখান থেকেই নতুন অধ্যায়ের শুরু।',
		isPublic: true,
		isUserOwned: false,
		supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-bangla-natural'],
		demoPitch: 1.25,
		demoRate: 0.96
	},
	{
		id: 'voice-tanvir',
		name: 'Tanvir',
		description: 'Friendly, conversational Dhaka Bangla tone for podcasts and product demos.',
		primaryLanguage: 'bn-BD',
		languageCodes: ['bn-BD', 'en-US'],
		style: 'Conversational',
		gender: 'Male',
		category: 'conversational',
		labels: ['Bangla', 'Conversational', 'Podcast'],
		sampleText: 'চলুন, একসাথে এমন কিছু তৈরি করি যা মানুষের দৈনন্দিন জীবন সহজ করবে।',
		isPublic: true,
		isUserOwned: false,
		supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-bangla-natural', 'vocalis-flash-v2'],
		demoPitch: 0.95,
		demoRate: 1.06
	},
	{
		id: 'voice-sofia',
		name: 'Sofia',
		description: 'Warm, grounded English voice designed for customer onboarding and storytelling.',
		primaryLanguage: 'en-US',
		languageCodes: ['en-US', 'en-GB'],
		style: 'Warm',
		gender: 'Female',
		category: 'narration',
		labels: ['English', 'Warm', 'Onboarding'],
		sampleText: 'Welcome back. Let me walk you through the highlights of your audio workspace.',
		isPublic: true,
		isUserOwned: false,
		supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-flash-v2'],
		usesLabel: '1.2M uses',
		demoPitch: 1.18,
		demoRate: 0.96
	},
	{
		id: 'voice-adam',
		name: 'Adam',
		description: 'Confident, studio-grade narrator built for product launches and commercials.',
		primaryLanguage: 'en-US',
		languageCodes: ['en-US'],
		style: 'Confident',
		gender: 'Male',
		category: 'broadcast',
		labels: ['English', 'Commercial', 'Studio'],
		sampleText: 'Let us build something thoughtful that audiences remember long after listening.',
		isPublic: true,
		isUserOwned: false,
		supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-flash-v2'],
		usesLabel: '980K uses',
		demoPitch: 0.9,
		demoRate: 1
	},
	{
		id: 'voice-emily',
		name: 'Emily',
		description: 'Bright and approachable conversational voice for tutorials and interactive UIs.',
		primaryLanguage: 'en-US',
		languageCodes: ['en-US', 'en-GB'],
		style: 'Friendly',
		gender: 'Female',
		category: 'conversational',
		labels: ['English', 'Friendly', 'Tutorials'],
		sampleText: 'Hi there! It is great to have you here. Let us generate your first clip.',
		isPublic: true,
		isUserOwned: false,
		supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-flash-v2'],
		usesLabel: '765K uses',
		demoPitch: 1.1,
		demoRate: 1.04
	},
	{
		id: 'voice-michael',
		name: 'Michael',
		description: 'Measured, crisp executive tone suited for briefings and training material.',
		primaryLanguage: 'en-US',
		languageCodes: ['en-US'],
		style: 'Professional',
		gender: 'Male',
		category: 'broadcast',
		labels: ['English', 'Corporate', 'Briefing'],
		sampleText: 'Here is a concise overview of this quarter performance and next milestones.',
		isPublic: true,
		isUserOwned: false,
		supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-flash-v2'],
		usesLabel: '622K uses',
		demoPitch: 0.98,
		demoRate: 0.96
	},
	{
		id: 'voice-daniel',
		name: 'Daniel',
		description: 'Deep cinematic voice tailored for documentaries and dramatic trailers.',
		primaryLanguage: 'en-GB',
		languageCodes: ['en-GB', 'en-US'],
		style: 'Deep',
		gender: 'Male',
		category: 'storytelling',
		labels: ['English', 'Documentary', 'Deep'],
		sampleText: 'In a world full of noise, clarity and warmth always stand apart.',
		isPublic: true,
		isUserOwned: false,
		supportedModelIds: ['vocalis-v3-multilingual', 'vocalis-flash-v2'],
		usesLabel: '590K uses',
		demoPitch: 0.74,
		demoRate: 0.92
	}
];

export const MOCK_CLONE_CONSTRAINTS: VoiceCloneConstraints = {
	minFiles: 1,
	maxFiles: 5,
	maxFileSizeBytes: 10 * 1024 * 1024,
	allowedMimeTypes: [
		'audio/wav',
		'audio/x-wav',
		'audio/mpeg',
		'audio/mp3',
		'audio/mp4',
		'audio/ogg',
		'audio/webm'
	],
	minDurationSeconds: 10,
	maxDurationSeconds: 180
};
