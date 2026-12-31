export interface SchemaIssue {
	readonly path: string;
	readonly message: string;
}

export type ParseResult<T> =
	| { readonly ok: true; readonly value: T }
	| { readonly ok: false; readonly issues: readonly SchemaIssue[] };

export interface Schema<T> {
	readonly parse: (input: unknown, path?: string) => ParseResult<T>;
	readonly optional: () => Schema<T | undefined>;
	readonly nullable: () => Schema<T | null>;
}

export type Infer<S> = S extends Schema<infer T> ? T : never;

function ok<T>(value: T): ParseResult<T> {
	return { ok: true, value };
}

function fail<T>(path: string, message: string): ParseResult<T> {
	return { ok: false, issues: [{ path: path || 'root', message }] };
}

function withModifiers<T>(baseParse: (input: unknown, path?: string) => ParseResult<T>): Schema<T> {
	const schema: Schema<T> = {
		parse: baseParse,
		optional: () =>
			withModifiers<T | undefined>((input, path = '') => {
				if (input === undefined) return ok(undefined);
				return baseParse(input, path);
			}),
		nullable: () =>
			withModifiers<T | null>((input, path = '') => {
				if (input === null) return ok(null);
				return baseParse(input, path);
			})
	};
	return schema;
}

export interface StringOptions {
	readonly min?: number;
	readonly max?: number;
	readonly trim?: boolean;
	readonly email?: boolean;
	readonly isoDate?: boolean;
	readonly message?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function string(options: StringOptions = {}): Schema<string> {
	return withModifiers((input, path = '') => {
		if (typeof input !== 'string') {
			return fail(path, options.message ?? 'Expected a string');
		}
		const val = options.trim ? input.trim() : input;
		if (options.min !== undefined && val.length < options.min) {
			return fail(
				path,
				options.message ??
					(options.min === 1
						? 'Must not be empty'
						: `Must be at least ${options.min} characters`)
			);
		}
		if (options.max !== undefined && val.length > options.max) {
			return fail(path, options.message ?? `Must be at most ${options.max} characters`);
		}
		if (options.email && !EMAIL_RE.test(val)) {
			return fail(path, options.message ?? 'Enter a valid email address');
		}
		if (options.isoDate && Number.isNaN(Date.parse(val))) {
			return fail(path, options.message ?? 'Expected a valid ISO date string');
		}
		return ok(val);
	});
}

export interface NumberOptions {
	readonly min?: number;
	readonly max?: number;
	readonly integer?: boolean;
	readonly message?: string;
}

export function number(options: NumberOptions = {}): Schema<number> {
	return withModifiers((input, path = '') => {
		if (typeof input !== 'number' || !Number.isFinite(input)) {
			return fail(path, options.message ?? 'Expected a finite number');
		}
		if (options.integer && !Number.isInteger(input)) {
			return fail(path, options.message ?? 'Expected an integer');
		}
		if (options.min !== undefined && input < options.min) {
			return fail(path, options.message ?? `Must be at least ${options.min}`);
		}
		if (options.max !== undefined && input > options.max) {
			return fail(path, options.message ?? `Must be at most ${options.max}`);
		}
		return ok(input);
	});
}

export function boolean(message?: string): Schema<boolean> {
	return withModifiers((input, path = '') => {
		if (typeof input !== 'boolean') {
			return fail(path, message ?? 'Expected a boolean');
		}
		return ok(input);
	});
}

export function literal<const T extends string | number | boolean>(expected: T): Schema<T> {
	return withModifiers((input, path = '') => {
		if (input !== expected) {
			return fail(path, `Expected ${String(expected)}`);
		}
		return ok(expected);
	});
}

export function oneOf<const T extends readonly string[]>(values: T, message?: string): Schema<T[number]> {
	const allowed = new Set<string>(values);
	return withModifiers((input, path = '') => {
		if (typeof input !== 'string' || !allowed.has(input)) {
			return fail(path, message ?? `Expected one of: ${values.join(', ')}`);
		}
		return ok(input as T[number]);
	});
}

export function array<T>(itemSchema: Schema<T>, options: { min?: number; max?: number } = {}): Schema<T[]> {
	return withModifiers((input, path = '') => {
		if (!Array.isArray(input)) {
			return fail(path, 'Expected an array');
		}
		if (options.min !== undefined && input.length < options.min) {
			return fail(path, `Expected at least ${options.min} item(s)`);
		}
		if (options.max !== undefined && input.length > options.max) {
			return fail(path, `Expected at most ${options.max} item(s)`);
		}
		const items: T[] = [];
		const issues: SchemaIssue[] = [];
		for (let i = 0; i < input.length; i++) {
			const itemPath = path ? `${path}[${i}]` : `[${i}]`;
			const res = itemSchema.parse(input[i], itemPath);
			if (res.ok) {
				items.push(res.value);
			} else {
				issues.push(...res.issues);
			}
		}
		return issues.length > 0 ? { ok: false, issues } : ok(items);
	});
}

export function object<Shape extends Record<string, Schema<unknown>>>(
	shape: Shape
): Schema<{ [K in keyof Shape]: Infer<Shape[K]> }> {
	return withModifiers((input, path = '') => {
		if (typeof input !== 'object' || input === null || Array.isArray(input)) {
			return fail(path, 'Expected an object');
		}
		const source = input as Record<string, unknown>;
		const out: Record<string, unknown> = {};
		const issues: SchemaIssue[] = [];

		for (const [key, fieldSchema] of Object.entries(shape)) {
			const fieldPath = path ? `${path}.${key}` : key;
			const res = fieldSchema.parse(source[key], fieldPath);
			if (res.ok) {
				if (res.value !== undefined) {
					out[key] = res.value;
				}
			} else {
				issues.push(...res.issues);
			}
		}

		if (issues.length > 0) {
			return { ok: false, issues };
		}
		return ok(out as { [K in keyof Shape]: Infer<Shape[K]> });
	});
}

export function union<Schemas extends readonly [Schema<unknown>, ...Schema<unknown>[]]>(
	schemas: Schemas
): Schema<Infer<Schemas[number]>> {
	return withModifiers((input, path = '') => {
		const collected: SchemaIssue[] = [];
		for (const candidate of schemas) {
			const res = candidate.parse(input, path);
			if (res.ok) {
				return ok(res.value as Infer<Schemas[number]>);
			}
			collected.push(...res.issues);
		}
		return {
			ok: false,
			issues: collected.length > 0 ? [collected[0]] : [{ path: path || 'root', message: 'Invalid value' }]
		};
	});
}

export function safeUrl(): Schema<string> {
	return withModifiers((input, path = '') => {
		if (typeof input !== 'string') {
			return fail(path, 'Expected a URL string');
		}
		const trimmed = input.trim();
		if (trimmed.startsWith('/')) {
			if (trimmed.startsWith('//')) {
				return fail(path, 'Protocol-relative URLs are not allowed');
			}
			return ok(trimmed);
		}
		try {
			const parsed = new URL(trimmed);
			if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:' && parsed.protocol !== 'blob:') {
				return fail(path, 'Unsupported URL protocol');
			}
			return ok(trimmed);
		} catch {
			return fail(path, 'Invalid URL');
		}
	});
}

export const s = {
	string,
	number,
	boolean,
	literal,
	oneOf,
	array,
	object,
	union,
	safeUrl
};
