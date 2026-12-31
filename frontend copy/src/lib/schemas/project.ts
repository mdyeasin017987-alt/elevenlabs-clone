import { s } from './schema';

export const projectToneSchema = s.oneOf(['tone-1', 'tone-2', 'tone-3', 'tone-4']);

export const projectSchema = s.object({
	id: s.string({ min: 1 }),
	title: s.string({ min: 1 }),
	description: s.string(),
	defaultVoiceId: s.string().optional(),
	defaultVoiceName: s.string().optional(),
	defaultLanguageCode: s.string().optional(),
	tone: projectToneSchema,
	generationCount: s.number({ integer: true, min: 0 }),
	totalDurationSeconds: s.number({ min: 0 }),
	createdAt: s.string({ isoDate: true }),
	updatedAt: s.string({ isoDate: true })
});

export const createProjectInputSchema = s.object({
	title: s.string({ trim: true, min: 1, max: 120, message: 'Project title is required.' }),
	description: s.string({ trim: true, max: 500 }).optional(),
	defaultVoiceId: s.string().optional(),
	defaultLanguageCode: s.string().optional(),
	tone: projectToneSchema.optional()
});
