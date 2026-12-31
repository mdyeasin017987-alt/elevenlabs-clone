import { s } from './schema';

export const usageSummarySchema = s.object({
	planId: s.string({ min: 1 }),
	planName: s.string({ min: 1 }),
	creditsRemaining: s.number({ min: 0 }),
	creditsUsed: s.number({ min: 0 }),
	creditsLimit: s.number({ min: 0 }),
	charactersUsedThisMonth: s.number({ min: 0 }),
	charactersLimit: s.number({ min: 0 }),
	pendingCredits: s.number({ min: 0 }),
	resetAt: s.string({ isoDate: true }),
	resetTimezone: s.string({ min: 1 })
});

export const usageLedgerEntrySchema = s.object({
	id: s.string({ min: 1 }),
	type: s.oneOf(['tts_generation', 'refund', 'grant', 'adjustment']),
	status: s.oneOf(['pending', 'settled', 'refunded']),
	creditsDelta: s.number(),
	characters: s.number({ min: 0 }),
	description: s.string(),
	generationId: s.string().optional(),
	createdAt: s.string({ isoDate: true })
});

export const usageEstimateSchema = s.object({
	characterCount: s.number({ integer: true, min: 0 }),
	estimatedCredits: s.number({ min: 0 }),
	sufficientCredits: s.boolean(),
	creditsRemaining: s.number({ min: 0 })
});
