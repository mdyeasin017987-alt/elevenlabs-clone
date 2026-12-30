import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { UsersService } from '../users/users.service.js';
import { EmailService } from './email.service.js';
import {
  REFRESH_COOKIE,
  baseCookieOptions,
  refreshCookieOptions,
} from './auth.cookies.js';
import { normalizeEmail, sha256 } from './token.util.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { Response } from 'express';
import type { User } from '../db/schema.js';

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dohnilabs-dummy-password', 12);

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private emailService: EmailService,
  ) {}

  async register(dto: RegisterDto) {
    const email = normalizeEmail(dto.email);
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const existing = await this.usersService.findByEmail(email);

    let emailSent = true;

    if (!existing) {
      const user = await this.usersService.create({
        email,
        name: dto.fullName.trim(),
        passwordHash,
      });
      emailSent = await this.issueVerification(user.id, user.email);
    } else if (!existing.isVerified && existing.passwordHash) {
      await this.usersService.update(existing.id, {
        name: dto.fullName.trim(),
        passwordHash,
      });
      emailSent = await this.issueVerification(existing.id, existing.email);
    }

    return {
      user: null,
      requiresEmailVerification: true,
      message: emailSent
        ? 'Registration successful. Please check your email to verify your account.'
        : 'Account created, but we could not send the verification email. Please use "Resend verification email" in a few minutes.',
    };
  }

  private async issueVerification(userId: string, email: string): Promise<boolean> {
    const token = randomBytes(32).toString('hex');
    await this.usersService.update(userId, {
      verificationToken: sha256(token),
      verificationTokenExpiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
    });
    return this.emailService.sendVerificationEmail(email, token);
  }

  async verifyEmail(
    token: string | undefined,
    password: string | undefined,
    res: Response,
  ) {
    if (!token || typeof token !== 'string') {
      throw new BadRequestException('Verification token is required');
    }

    const user = await this.usersService.findByVerificationToken(sha256(token));

    if (!user || !user.verificationToken) {
      throw new BadRequestException('Invalid verification token');
    }

    if (
      !user.verificationTokenExpiresAt ||
      user.verificationTokenExpiresAt <= new Date()
    ) {
      throw new BadRequestException(
        'Verification token has expired. Please request a new one',
      );
    }

    // The link goes to the mailbox owner, so also require the password used at
    // sign-up. Otherwise someone who pre-registered another person's email
    // could get that person to verify an account whose password they know.
    const passwordOk =
      !!password &&
      !!user.passwordHash &&
      (await bcrypt.compare(password, user.passwordHash));
    if (!passwordOk) {
      throw new BadRequestException(
        'That password does not match the one used to sign up. If this was not you, ignore this email; otherwise register again.',
      );
    }

    const verified = await this.usersService.update(user.id, {
      isVerified: true,
      verificationToken: null,
      verificationTokenExpiresAt: null,
    });

    await this.createSession(verified, res);

    return { message: 'Email verified successfully. You can now sign in.' };
  }

  async resendVerification(email?: string) {
    const message =
      'If an unverified account with that email exists, a verification link has been sent.';

    if (!email) return { message };

    const user = await this.usersService.findByEmail(normalizeEmail(email));
    if (!user || user.isVerified) return { message };

    await this.issueVerification(user.id, user.email);
    return { message };
  }

  async login(dto: LoginDto, res: Response) {
    const user = await this.usersService.findByEmail(normalizeEmail(dto.email));

    const passwordMatch = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !user.passwordHash || !passwordMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isVerified) {
      throw new UnauthorizedException(
        'Please verify your email before logging in',
      );
    }

    const accessToken = await this.createSession(user, res);

    return { accessToken, user: this.toPublicUser(user) };
  }

  /** Starts a new device session, or rotates an existing one when `previous` is given. */
  async createSession(
    user: User,
    res: Response,
    previous?: { sid: string; hash: string },
  ): Promise<string> {
    const sid = previous?.sid ?? randomUUID();
    const tokens = await this.generateTokens(user, sid);
    const tokenHash = sha256(tokens.refreshToken);
    const expiresAt = new Date(this.jwtService.decode(tokens.refreshToken).exp * 1000);

    if (!previous) {
      await this.usersService.addSession({ id: sid, userId: user.id, tokenHash, expiresAt });
    } else if (!(await this.usersService.rotateSession(sid, previous.hash, tokenHash, expiresAt))) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    res.cookie(
      REFRESH_COOKIE,
      tokens.refreshToken,
      refreshCookieOptions(this.configService),
    );
    return tokens.accessToken;
  }

  async refresh(refreshToken: string | undefined, res: Response) {
    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }

    let payload: { sub: string; email: string; tokenVersion?: number; sid?: string };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.usersService.findById(payload.sub);

    if (
      !user ||
      (payload.tokenVersion ?? 0) !== user.tokenVersion ||
      !payload.sid
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const accessToken = await this.createSession(user, res, {
      sid: payload.sid,
      hash: sha256(refreshToken),
    });

    return { accessToken, user: this.toPublicUser(user) };
  }

  async logout(refreshToken: string | undefined, res: Response) {
    if (refreshToken) {
      try {
        const payload = await this.jwtService.verifyAsync<{ sid?: string }>(
          refreshToken,
          { secret: this.configService.get('JWT_REFRESH_SECRET') },
        );
        // Only this device signs out; other sessions stay active.
        if (payload.sid) {
          await this.usersService.deleteSession(payload.sid, sha256(refreshToken));
        }
      } catch {
        // nothing to revoke
      }
    }

    res.clearCookie(REFRESH_COOKIE, baseCookieOptions(this.configService));
    return { message: 'Logged out successfully.' };
  }

  async forgotPassword(email: string) {
    const message =
      'If an account with that email exists, a reset link has been sent.';

    const user = await this.usersService.findByEmail(normalizeEmail(email));
    if (!user) return { message };

    const resetToken = randomBytes(32).toString('hex');
    await this.usersService.update(user.id, {
      resetToken: sha256(resetToken),
      resetTokenExpiresAt: new Date(Date.now() + RESET_TTL_MS),
    });

    await this.emailService.sendPasswordResetEmail(user.email, resetToken);
    return { message };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.usersService.findByResetToken(sha256(token));

    if (!user || !user.resetToken) {
      throw new BadRequestException('Invalid reset token');
    }

    if (!user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
      throw new BadRequestException(
        'Reset token has expired. Please request a new one',
      );
    }

    await this.usersService.update(user.id, {
      passwordHash: await bcrypt.hash(newPassword, 12),
      resetToken: null,
      resetTokenExpiresAt: null,
      isVerified: true,
      verificationToken: null,
      verificationTokenExpiresAt: null,
      refreshTokenHash: null,
      tokenVersion: user.tokenVersion + 1,
    });

    return { message: 'Password reset successful. You can now log in.' };
  }

  toPublicUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.name ?? user.email.split('@')[0],
      workspaceName:
        user.workspaceName ??
        `${(user.name ?? 'My').split(/\s+/)[0]}'s workspace`,
      emailVerified: user.isVerified,
      onboardingCompleted: Boolean(user.preferences?.onboardingCompleted),
      role: user.role,
      createdAt: user.createdAt.toISOString(),
    };
  }

  private async generateTokens(user: User, sid: string) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
      sid,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get('JWT_ACCESS_EXPIRES_IN'),
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN'),
      jwtid: randomUUID(),
    });

    return { accessToken, refreshToken };
  }
}
