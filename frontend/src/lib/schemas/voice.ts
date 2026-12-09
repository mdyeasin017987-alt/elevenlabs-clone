import { s } from './schema';

export const voiceSchema = s.object({
	id: s.string({ min: 1 }),
	name: s.string({ min: 1 }),
	description: s.string(),
	primaryLanguage: s.string({ min: 2 }),
	languageCodes: s.array(s.string({ min: 2 })),
	style: s.string({ min: 1 }),
	gender: s.string().optional(),
	category: s.string({ min: 1 }),
	labels: s.array(s.string()),
	previewUrl: s.safeUrl().optional(),
	sampleText: s.string(),
	isPublic: s.boolean(),
	isUserOwned: s.boolean(),
	supportedModelIds: s.array(s.string()),
	usesLabel: s.string().optional(),
	demoPitch: s.number().optional(),
	demoRate: s.number().optional()
});

export const voiceCategorySchema = s.object({
	id: s.string({ min: 1 }),
	label: s.string({ min: 1 }),
	count: s.number({ integer: true, min: 0 }).optional()
});

export const voicePreviewSchema = s.object({
	voiceId: s.string({ min: 1 }),
	audioUrl: s.safeUrl().optional(),
	mimeType: s.string().optional(),
	durationSeconds: s.number({ min: 0 }).optional(),
	sampleText: s.string()
});

export const voiceCloneSchema = s.object({
	id: s.string({ min: 1 }),
	name: s.string({ min: 1 }),
	description: s.string(),
	languageCode: s.string({ min: 2 }),
	status: s.oneOf(['queued', 'processing', 'ready', 'failed']),
	sampleCount: s.number({ integer: true, min: 1 }),
	failureReason: s.string().optional(),
	voiceId: s.string().optional(),
	createdAt: s.string({ isoDate: true }),
	updatedAt: s.string({ isoDate: true })
});
