// backend/backend/src/auth/google-oauth.service.ts
import {
  Injectable,
  Logger,
  UnauthorizedException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import {
  GOOGLE_STATE_COOKIE,
  baseCookieOptions,
  oauthStateCookieOptions,
} from './auth.cookies.js';

@Injectable()
export class GoogleOAuthService {
  private readonly logger = new Logger(GoogleOAuthService.name);

    constructor(
    private readonly config: ConfigService,
    private readonly users: UsersService,
    private readonly auth: AuthService,
  ) {}

  start(res: Response): void {
    if (
      !this.config.get<string>('GOOGLE_CLIENT_ID') ||
      !this.config.get<string>('GOOGLE_CLIENT_SECRET')
    ) {
      throw new ServiceUnavailableException('Google sign-in is not configured');
    }

    const state = randomBytes(32).toString('hex');

    res.cookie(GOOGLE_STATE_COOKIE, state, oauthStateCookieOptions(this.config));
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
    const storedState = req.cookies?.[GOOGLE_STATE_COOKIE] as
      | string
      | undefined;

    res.clearCookie(GOOGLE_STATE_COOKIE, baseCookieOptions(this.config));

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
          signal: AbortSignal.timeout(10_000),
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
          signal: AbortSignal.timeout(10_000),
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
  if (user.googleId && user.googleId !== profile.id) {
    throw new ConflictException(
      'This account is already linked to another Google account',
    );
  }

  user = await this.users.update(user.id, {
    googleId: profile.id,
    // verify না করা account হলে আগের password ও token বাতিল
    ...(!user.isVerified && {
      isVerified: true,
      passwordHash: null,
      verificationToken: null,
      verificationTokenExpiresAt: null,
      refreshTokenHash: null,
      tokenVersion: user.tokenVersion + 1,
    }),
  });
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

      await this.auth.createSession(user, res);
      
      const frontendUrl =
        this.config.getOrThrow<string>('FRONTEND_URL').replace(/\/$/, '');

      // The refresh token is delivered only as an HttpOnly cookie. The callback
      // page obtains a short-lived access token through POST /auth/refresh.
      res.redirect(`${frontendUrl}/auth/callback`);
    } catch (error) {
      this.logger.error('Google OAuth failed', error instanceof Error ? error.stack : String(error));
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
