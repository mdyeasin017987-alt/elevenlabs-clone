import { s } from './schema';

export const authUserSchema = s.object({
	id: s.string({ min: 1 }),
	email: s.string({ email: true }),
	fullName: s.string({ min: 1 }),
	workspaceName: s.string({ min: 1 }).optional(),
	avatarUrl: s.safeUrl().optional(),
	emailVerified: s.boolean(),
	onboardingCompleted: s.boolean().optional(),
	role: s.string().optional(),
	createdAt: s.string({ isoDate: true })
});

export const authSessionSchema = s.object({
	accessToken: s.string({ min: 1 }).optional(),
	user: authUserSchema.nullable(),
	requiresEmailVerification: s.boolean().optional(),
	message: s.string().optional()
});

export const loginInputSchema = s.object({
	email: s.string({ trim: true, email: true, message: 'Enter a valid email address.' }),
	password: s.string({ min: 1, message: 'Password is required.' })
});

export const registerInputSchema = s.object({
	fullName: s.string({ trim: true, min: 1, max: 120, message: 'Enter your full name.' }),
	email: s.string({ trim: true, email: true, message: 'Enter a valid email address.' }),
	password: s.string({ min: 8, max: 128, message: 'Password must be at least 8 characters.' })
});

export const forgotPasswordInputSchema = s.object({
	email: s.string({ trim: true, email: true, message: 'Enter a valid email address.' })
});

export const resetPasswordInputSchema = s.object({
	token: s.string({ trim: true, min: 1, message: 'Reset token is missing.' }),
	password: s.string({ min: 8, max: 128, message: 'Password must be at least 8 characters.' })
});

export const verifyEmailInputSchema = s.object({
	token: s.string({ trim: true, min: 1, message: 'Verification token or code is required.' }),
	password: s.string({ min: 1, message: 'Password is required.' })
});
