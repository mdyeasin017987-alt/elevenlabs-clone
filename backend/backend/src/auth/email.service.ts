import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

const SANDBOX_SENDER = 'onboarding@resend.dev';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend: Resend;
  private readonly from: string;

  constructor(private configService: ConfigService) {
    this.resend = new Resend(this.configService.get('RESEND_API_KEY'));
    this.from =
      this.configService.get<string>('EMAIL_FROM') ??
      `Dohnilabs <${SANDBOX_SENDER}>`;

    if (this.from.includes(SANDBOX_SENDER)) {
      this.logger.warn(
        "EMAIL_FROM is not set. Resend's sandbox sender can only deliver to the Resend account owner. " +
          'Verify a domain in Resend and set EMAIL_FROM="Dohnilabs <no-reply@your-domain.com>".',
      );
    }
  }

  private async send(to: string, subject: string, html: string): Promise<boolean> {
    try {
      const { error } = await this.resend.emails.send({
        from: this.from,
        to,
        subject,
        html,
      });
      if (error) {
        this.logger.error(`Email "${subject}" was rejected: ${error.message}`);
        return false;
      }
      return true;
    } catch (thrown) {
      this.logger.error(
        `Email "${subject}" failed: ${thrown instanceof Error ? thrown.message : 'unknown error'}`,
      );
      return false;
    }
  }

  private frontendUrl(): string {
    return (this.configService.get<string>('FRONTEND_URL') ?? '').replace(/\/$/, '');
  }

  sendVerificationEmail(email: string, token: string): Promise<boolean> {
    const url = `${this.frontendUrl()}/verify-email?token=${encodeURIComponent(token)}`;
    return this.send(
      email,
      'Verify your email',
      `
        <h2>Welcome! Please verify your email</h2>
        <p>Click the link below to verify your email address. This link expires in 24 hours.</p>
        <a href="${url}">Verify Email</a>
        <p>If you didn't create an account, you can safely ignore this email.</p>
      `,
    );
  }

  sendPasswordResetEmail(email: string, token: string): Promise<boolean> {
    const url = `${this.frontendUrl()}/reset-password?token=${encodeURIComponent(token)}`;
    return this.send(
      email,
      'Reset your password',
      `
        <h2>Password Reset Request</h2>
        <p>Click the link below to reset your password. This link expires in 1 hour.</p>
        <a href="${url}">Reset Password</a>
        <p>If you didn't request a password reset, you can safely ignore this email.</p>
      `,
    );
  }

  sendAccountExistsEmail(email: string): Promise<boolean> {
    return this.send(
      email,
      'You already have an account',
      `
        <h2>You already have an account</h2>
        <p>Someone tried to sign up with this email. If it was you, sign in with Google or your password.</p>
        <p><a href="${this.frontendUrl()}/sign-in">Sign in</a> or <a href="${this.frontendUrl()}/forgot-password">set a new password</a></p>
        <p>If it wasn't you, you can safely ignore this email.</p>
      `,
    );
  }
}
