import { s } from './schema';
import { ttsGenerationStatusSchema, ttsOutputFormatSchema } from './tts';

export const historyItemSchema = s.object({
	id: s.string({ min: 1 }),
	generationId: s.string({ min: 1 }),
	title: s.string({ min: 1 }),
	textPreview: s.string(),
	fullText: s.string(),
	voiceId: s.string({ min: 1 }),
	voiceName: s.string({ min: 1 }),
	modelId: s.string({ min: 1 }),
	modelName: s.string({ min: 1 }),
	languageCode: s.string({ min: 2 }),
	status: ttsGenerationStatusSchema,
	outputFormat: ttsOutputFormatSchema,
	durationSeconds: s.number({ min: 0 }).optional(),
	audioUrl: s.safeUrl().optional(),
	canDownload: s.boolean(),
	projectId: s.string().optional(),
	projectTitle: s.string().optional(),
	creditsCharged: s.number({ min: 0 }).optional(),
	createdAt: s.string({ isoDate: true })
});
