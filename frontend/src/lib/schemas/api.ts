import { s, type Schema } from './schema';

export const responseMetaSchema = s.object({
	requestId: s.string().optional(),
	timestamp: s.string().optional()
});

export const paginationMetaSchema = s.object({
	page: s.number({ integer: true, min: 1 }),
	limit: s.number({ integer: true, min: 1 }),
	total: s.number({ integer: true, min: 0 }),
	totalPages: s.number({ integer: true, min: 0 }),
	requestId: s.string().optional(),
	timestamp: s.string().optional()
});

export const fieldValidationErrorSchema = s.object({
	field: s.string().optional(),
	message: s.string({ min: 1 }),
	code: s.string().optional()
});

export const apiErrorEnvelopeSchema = s.object({
	success: s.literal(false),
	error: s.object({
		code: s.string({ min: 1 }),
		message: s.string({ min: 1 }),
		details: s.array(fieldValidationErrorSchema).optional(),
		requestId: s.string().optional()
	})
});

export function apiSuccessEnvelopeSchema<T>(dataSchema: Schema<T>) {
	return s.object({
		success: s.literal(true),
		data: dataSchema,
		meta: responseMetaSchema.optional()
	});
}

export function apiPaginatedEnvelopeSchema<T>(itemSchema: Schema<T>) {
	return s.object({
		success: s.literal(true),
		data: s.array(itemSchema),
		meta: paginationMetaSchema
	});
}

export const messageResponseSchema = s.object({
	message: s.string({ min: 1 })
});
