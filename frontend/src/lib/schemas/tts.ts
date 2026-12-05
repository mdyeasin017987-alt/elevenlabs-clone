import { s } from './schema';

export const ttsOutputFormatSchema = s.oneOf(['mp3', 'wav', 'ogg', 'pcm']);
export const ttsModelStatusSchema = s.oneOf(['available', 'beta', 'maintenance', 'deprecated']);
export const ttsGenerationStatusSchema = s.oneOf([
	'queued',
	'processing',
	'completed',
	'failed',
	'cancelled'
]);

export const ttsModelCapabilitiesSchema = s.object({
	speed: s.boolean(),
	pitch: s.boolean(),
	stability: s.boolean(),
	similarity: s.boolean(),
	style: s.boolean(),
	speakerBoost: s.boolean(),
	supportsCancel: s.boolean()
});

export const ttsModelSchema = s.object({
	id: s.string({ min: 1 }),
	name: s.string({ min: 1 }),
	shortCode: s.string({ min: 1 }),
	description: s.string(),
	isNew: s.boolean(),
	status: ttsModelStatusSchema,
	tags: s.array(s.string()),
	supportedLanguages: s.array(s.string({ min: 2 })),
	maxInputLength: s.number({ integer: true, min: 1 }),
	supportedOutputFormats: s.array(ttsOutputFormatSchema, { min: 1 }),
	defaultOutputFormat: ttsOutputFormatSchema,
	capabilities: ttsModelCapabilitiesSchema,
	supportsCustomVoices: s.boolean()
});

export const ttsAudioAssetSchema = s.object({
	url: s.safeUrl(),
	mimeType: s.string({ min: 1 }),
	durationSeconds: s.number({ min: 0 }),
	fileSizeBytes: s.number({ min: 0 }).optional(),
	expiresAt: s.string({ isoDate: true }).optional(),
	filename: s.string().optional()
});

export const ttsGenerationSchema = s.object({
	id: s.string({ min: 1 }),
	title: s.string().optional(),
	text: s.string(),
	voiceId: s.string({ min: 1 }),
	voiceName: s.string({ min: 1 }),
	modelId: s.string({ min: 1 }),
	modelName: s.string({ min: 1 }),
	languageCode: s.string({ min: 2 }),
	outputFormat: ttsOutputFormatSchema,
	status: ttsGenerationStatusSchema,
	progressPercent: s.number({ min: 0, max: 100 }).optional(),
	estimatedDurationSeconds: s.number({ min: 0 }).optional(),
	audio: ttsAudioAssetSchema.optional(),
	usage: s
		.object({
			characters: s.number({ integer: true, min: 0 }),
			creditsCharged: s.number({ min: 0 }),
			settled: s.boolean()
		})
		.optional(),
	error: s
		.object({
			code: s.string({ min: 1 }),
			message: s.string({ min: 1 })
		})
		.optional(),
	projectId: s.string().optional(),
	createdAt: s.string({ isoDate: true }),
	updatedAt: s.string({ isoDate: true }),
	completedAt: s.string({ isoDate: true }).optional()
});
