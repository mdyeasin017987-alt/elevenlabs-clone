import { s } from './schema';

export const roleIdSchema = s.oneOf([
	'personal',
	'creator',
	'developer',
	'business',
	'voice-artist',
	'education',
	'other'
]);

export const purposeIdSchema = s.oneOf([
	'tts',
	'cloning',
	'audiobook',
	'content',
	'dubbing',
	'api',
	'other'
]);

export const paletteIdSchema = s.oneOf(['ink', 'blue', 'violet', 'emerald', 'rose']);
export const themeModeSchema = s.oneOf(['light', 'dark', 'system']);

export const userPreferencesSchema = s.object({
	language: s.string({ min: 2, max: 20 }),
	themeMode: themeModeSchema,
	palette: paletteIdSchema,
	marketingUpdates: s.boolean(),
	role: s.union([roleIdSchema, s.literal('')]).optional(),
	purposes: s.array(purposeIdSchema),
	otherPurposeNote: s.string({ max: 300 }),
	referralSource: s.string({ max: 100 }).optional(),
	onboardingCompleted: s.boolean(),
	onboardingSkipped: s.boolean()
});

export const updateProfileInputSchema = s.object({
	fullName: s.string({ trim: true, min: 1, max: 120, message: 'Full name is required.' }),
	workspaceName: s.string({ trim: true, min: 1, max: 120 }).optional()
});
