// backend/backend/src/auth/google-oauth.service.ts

import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class GoogleOAuthService {
  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  private get isProduction(): boolean {
    return this.config.get('NODE_ENV') === 'production';
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: 'lax' as const,
      path: '/api/v1/auth',
    };
  }

  start(res: Response): void {
    const state = randomBytes(32).toString('hex');

    res.cookie('google_oauth_state', state, {
      ...this.cookieOptions(),
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: this.config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      redirect_uri: this.config.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });

    res.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    );
  }

  async callback(
    req: Request,
    res: Response,
    code: string,
    returnedState: string,
  ): Promise<void> {
    const storedState = req.cookies?.google_oauth_state as
      | string
      | undefined;

    res.clearCookie('google_oauth_state', this.cookieOptions());

    try {
      if (
        !storedState ||
        !returnedState ||
        storedState.length !== returnedState.length ||
        !timingSafeEqual(
          Buffer.from(storedState),
          Buffer.from(returnedState),
        )
      ) {
        throw new UnauthorizedException('Invalid OAuth state');
      }

      if (!code) {
        throw new UnauthorizedException('Missing Google authorization code');
      }

      const tokenResponse = await fetch(
        'https://oauth2.googleapis.com/token',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            code,
            client_id: this.config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
            client_secret: this.config.getOrThrow<string>(
              'GOOGLE_CLIENT_SECRET',
            ),
            redirect_uri: this.config.getOrThrow<string>(
              'GOOGLE_CALLBACK_URL',
            ),
            grant_type: 'authorization_code',
          }),
        },
      );

      if (!tokenResponse.ok) {
        throw new UnauthorizedException('Google token exchange failed');
      }

      const tokenData = (await tokenResponse.json()) as {
        access_token?: string;
      };

      if (!tokenData.access_token) {
        throw new UnauthorizedException('Google access token missing');
      }

      const profileResponse = await fetch(
        'https://www.googleapis.com/oauth2/v2/userinfo',
        {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
          },
        },
      );

      if (!profileResponse.ok) {
        throw new UnauthorizedException('Unable to retrieve Google profile');
      }

      const profile = (await profileResponse.json()) as {
        id: string;
        email: string;
        verified_email: boolean;
        name?: string;
        picture?: string;
      };

      if (!profile.id || !profile.email || !profile.verified_email) {
        throw new UnauthorizedException(
          'Google account must have a verified email',
        );
      }

      const email = profile.email.toLowerCase().trim();

      let user = await this.users.findByGoogleId(profile.id);

      if (user) {
        if (user.email !== email) {
          throw new UnauthorizedException(
            'Google account email does not match linked account',
          );
        }
      } else {
        user = await this.users.findByEmail(email);

        if (user) {
          if (!user.isVerified) {
            throw new UnauthorizedException(
              'Verify your existing email account before linking Google',
            );
          }

          if (user.googleId && user.googleId !== profile.id) {
            throw new ConflictException(
              'This account is already linked to another Google account',
            );
          }

          user = await this.users.update(user.id, {
            googleId: profile.id,
          });
        } else {
          user = await this.users.create({
            email,
            name: profile.name ?? email.split('@')[0],
            googleId: profile.id,
            passwordHash: null,
            isVerified: true,
          });
        }
      }

      if (!user) {
        throw new UnauthorizedException('Unable to resolve user account');
      }

      const payload = {
        sub: user.id,
        email: user.email,
        role: user.role,
      };

      const accessToken = await this.jwt.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.config.get('JWT_ACCESS_EXPIRES_IN', '15m'),
      });

      const refreshToken = await this.jwt.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'),
      });

      const bcrypt = await import('bcryptjs');
      const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

      await this.users.update(user.id, { refreshTokenHash });

      res.cookie('refresh_token', refreshToken, {
        httpOnly: true,
        secure: this.isProduction,
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/api/v1/auth',
      });

      const frontendUrl =
        this.config.getOrThrow<string>('FRONTEND_URL').replace(/\/$/, '');

      res.redirect(
        `${frontendUrl}/auth/callback#access_token=${encodeURIComponent(accessToken)}`,
      );
    } catch (error) {
      const frontendUrl =
        this.config.getOrThrow<string>('FRONTEND_URL').replace(/\/$/, '');

      const reason =
        error instanceof ConflictException
          ? 'account_conflict'
          : 'google_oauth_failed';

      res.redirect(`${frontendUrl}/sign-in?error=${reason}`);
    }
  }
  }
