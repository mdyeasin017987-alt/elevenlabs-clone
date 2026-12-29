/** Static presentation defaults for onboarding and voice previews. */

export const currentUser = { name: 'Sahadat', workspace: 'Personal workspace' } as const;

export type VoiceLang = 'bn-BD' | 'en-US' | 'en-GB';

export type Voice = {
	name: string;
	style: string;
	detail: 'Female' | 'Male';
	lang: VoiceLang;
	sample: string;
	/** Browser speech has no real "voices", so each one gets its own pitch/rate to sound different. */
	pitch: number;
	rate: number;
	/** Present only for trending voices. */
	uses?: string;
};

export const languages = [
	{ value: 'bn-BD', label: 'Bangla (Bangladesh)' },
	{ value: 'en-US', label: 'English (United States)' },
	{ value: 'en-GB', label: 'English (United Kingdom)' },
	{ value: 'hi-IN', label: 'Hindi (India)' },
	{ value: 'es-ES', label: 'Spanish (Spain)' }
] as const;

export const voices: readonly Voice[] = [
	{ name: 'Ayesha', style: 'Natural', detail: 'Female', lang: 'bn-BD', sample: 'আসুন, আপনার গল্পটা শুরু করা যাক।', pitch: 1.15, rate: 1 },
	{ name: 'Rahim', style: 'Natural', detail: 'Male', lang: 'bn-BD', sample: 'প্রতিটি নতুন দিন নিয়ে আসে নতুন সম্ভাবনা।', pitch: 0.85, rate: 1 },
	{ name: 'Sadia', style: 'Expressive', detail: 'Female', lang: 'bn-BD', sample: 'এই মুহূর্তটিকে মনে রাখুন।', pitch: 1.3, rate: 0.95 },
	{ name: 'Tanvir', style: 'Conversational', detail: 'Male', lang: 'bn-BD', sample: 'চলুন, একসাথে কিছু তৈরি করি।', pitch: 0.95, rate: 1.1 },
	{ name: 'Sofia', style: 'Warm', detail: 'Female', lang: 'en-US', sample: 'Welcome back. Let me read that story to you.', pitch: 1.2, rate: 0.95, uses: '1.2M uses' },
	{ name: 'Adam', style: 'Confident', detail: 'Male', lang: 'en-US', sample: 'Let us build something people will remember.', pitch: 0.9, rate: 1, uses: '980K uses' },
	{ name: 'Emily', style: 'Friendly', detail: 'Female', lang: 'en-US', sample: 'Hi there! It is great to meet you.', pitch: 1.1, rate: 1.05, uses: '765K uses' },
	{ name: 'Michael', style: 'Professional', detail: 'Male', lang: 'en-US', sample: 'Here is a quick summary of this quarter.', pitch: 1, rate: 0.95, uses: '622K uses' },
	{ name: 'Daniel', style: 'Deep', detail: 'Male', lang: 'en-US', sample: 'In a world of endless noise, one voice stands out.', pitch: 0.7, rate: 0.9, uses: '590K uses' }
];

/** Paste your public Cloudflare R2 folder URL here. */
const R2_VOICE_URL = 'https://pub-xxxxxxxx.r2.dev/voice-samples';

/** R2 file for a voice, for example .../voice-ayesha.wav */
export function voiceSampleUrl(name: string): string {
	return `${R2_VOICE_URL}/voice-${name.toLowerCase()}.wav`;
}

export const trendingVoices = voices.filter((voice) => voice.uses);

export function voiceByName(name: string): Voice {
	return voices.find((voice) => voice.name === name) ?? voices[0];
}
