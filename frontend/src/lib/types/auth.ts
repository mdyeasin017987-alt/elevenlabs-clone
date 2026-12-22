export interface AuthUser {
	readonly id: string;
	readonly email: string;
	readonly fullName: string;
	readonly workspaceName?: string;
	readonly avatarUrl?: string;
	readonly emailVerified: boolean;
	readonly onboardingCompleted?: boolean;
	readonly role?: string;
	readonly createdAt: string;
}

export interface LoginInput {
	readonly email: string;
	readonly password: string;
}

export interface RegisterInput {
	readonly fullName: string;
	readonly email: string;
	readonly password: string;
}

export interface ForgotPasswordInput {
	readonly email: string;
}

export interface ResetPasswordInput {
	readonly token: string;
	readonly password: string;
}

export interface VerifyEmailInput {
	readonly token: string;
	readonly password: string;
}

export interface ResendVerificationInput {
	readonly email?: string;
}

export interface AuthSessionResult {
	readonly accessToken?: string;
	readonly user: AuthUser | null;
	readonly requiresEmailVerification?: boolean;
	readonly message?: string;
}

export interface MessageResult {
	readonly message: string;
}
