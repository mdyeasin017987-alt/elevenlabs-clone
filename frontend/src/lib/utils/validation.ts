import type { Schema } from '#lib/schemas/schema';
import type { FieldValidationError } from '#lib/types/api';

export function validateWithSchema<T>(
	schema: Schema<T>,
	input: unknown
):
	| { readonly ok: true; readonly data: T }
	| { readonly ok: false; readonly fieldErrors: Record<string, string>; readonly message: string } {
	const parsed = schema.parse(input);
	if (parsed.ok) {
		return { ok: true, data: parsed.value };
	}

	const fieldErrors: Record<string, string> = {};
	for (const issue of parsed.issues) {
		if (!fieldErrors[issue.path]) {
			fieldErrors[issue.path] = issue.message;
		}
	}

	return {
		ok: false,
		fieldErrors,
		message: parsed.issues[0]?.message ?? 'Please check the highlighted fields.'
	};
}

export function mapValidationDetails(
	details: readonly FieldValidationError[] | undefined
): Record<string, string> {
	const out: Record<string, string> = {};
	if (!details) return out;
	for (const item of details) {
		if (item.field && !out[item.field]) {
			out[item.field] = item.message;
		}
	}
	return out;
}
