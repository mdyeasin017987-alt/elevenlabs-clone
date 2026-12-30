/**
 * Voice catalogue.
 *
 * Ported from the ElevenLabs-clone frontend (mocks/fixtures/catalog.ts) so the
 * UI sees the same voices. It lives in code (not in the database) because it
 * is read-only reference data, exactly like the models list.
 *
 * `engineVoice` is the voice name the Maya3 inference server understands.
 * Only "Ahana" is confirmed (it is the voice used in inference/maya3/test_voice.py).
 * Voices without `engineVoice` fall back to MAYA3_DEFAULT_VOICE from .env.
 * When you learn the real Maya3 voice names, set `engineVoice` on each entry.
 */
export interface VoiceCatalogEntry {
  id: string;
  name: string;
  description: string;
  primaryLanguage: string;
  languageCodes: string[];
  style: string;
  gender?: string;
  category: string;
  labels: string[];
  previewUrl?: string;
  sampleText: string;
  isPublic: boolean;
  isUserOwned: boolean;
  supportedModelIds: string[];
  usesLabel?: string;
  demoPitch?: number;
  demoRate?: number;
  engineVoice?: string;
}

export const VOICE_CATEGORIES: { id: string; label: string }[] = [
  { id: 'all', label: 'All Voices' },
  { id: 'narration', label: 'Narration' },
  { id: 'conversational', label: 'Conversational' },
  { id: 'broadcast', label: 'Broadcast' },
  { id: 'storytelling', label: 'Storytelling' },
];

export const VOICES: VoiceCatalogEntry[] = [
  {
    id: 'voice-ayesha',
    engineVoice: 'Jahnavi',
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
    supportedModelIds: ['maya3', 'fish-s3-pro'],
    usesLabel: '640K uses',
    demoPitch: 1.15,
    demoRate: 1
  },
  {
    id: 'voice-rahim',
    engineVoice: 'Siddhant',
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
    supportedModelIds: ['maya3', 'fish-s3-pro'],
    demoPitch: 0.85,
    demoRate: 1
  },
  {
    id: 'voice-sadia',
    engineVoice: 'Charvi',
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
    supportedModelIds: ['maya3', 'fish-s3-pro'],
    demoPitch: 1.25,
    demoRate: 0.96
  },
  {
    id: 'voice-tanvir',
    engineVoice: 'Satvik',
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
    supportedModelIds: ['maya3', 'fish-s3-pro'],
    demoPitch: 0.95,
    demoRate: 1.06
  },
  {
    id: 'voice-sofia',
    engineVoice: 'Nivedita',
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
    supportedModelIds: ['maya3', 'fish-s3-pro'],
    usesLabel: '1.2M uses',
    demoPitch: 1.18,
    demoRate: 0.96
  },
  {
    id: 'voice-adam',
    engineVoice: 'Abhay',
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
    supportedModelIds: ['maya3', 'fish-s3-pro'],
    usesLabel: '980K uses',
    demoPitch: 0.9,
    demoRate: 1
  },
  {
    id: 'voice-emily',
    engineVoice: 'Tanushree',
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
    supportedModelIds: ['maya3', 'fish-s3-pro'],
    usesLabel: '765K uses',
    demoPitch: 1.1,
    demoRate: 1.04
  },
  {
    id: 'voice-michael',
    engineVoice: 'Akshat',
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
    supportedModelIds: ['maya3', 'fish-s3-pro'],
    usesLabel: '622K uses',
    demoPitch: 0.98,
    demoRate: 0.96
  },
  {
    id: 'voice-daniel',
    engineVoice: 'Vasant',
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
    supportedModelIds: ['maya3', 'fish-s3-pro'],
    usesLabel: '590K uses',
    demoPitch: 0.74,
    demoRate: 0.92
  }
];
