import type { ConfigService } from '@nestjs/config';
import type { CookieOptions } from 'express';

export const REFRESH_COOKIE = 'refresh_token';
export const GOOGLE_STATE_COOKIE = 'google_oauth_state';
export const AUTH_COOKIE_PATH = '/api/v1/auth';
export const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function baseCookieOptions(config: ConfigService): CookieOptions {
  const sameSite = (config.get<string>('COOKIE_SAME_SITE') ?? 'lax') as
    | 'lax'
    | 'strict'
    | 'none';
  const isProduction = config.get<string>('NODE_ENV') === 'production';
  const domain = config.get<string>('COOKIE_DOMAIN') || undefined;

  return {
    httpOnly: true,
    secure: isProduction || sameSite === 'none',
    sameSite,
    path: AUTH_COOKIE_PATH,
    ...(domain ? { domain } : {}),
  };
}

export function refreshCookieOptions(config: ConfigService): CookieOptions {
  return { ...baseCookieOptions(config), maxAge: REFRESH_COOKIE_MAX_AGE_MS };
}

export function oauthStateCookieOptions(config: ConfigService): CookieOptions {
  const base = baseCookieOptions(config);
  return {
    ...base,
    sameSite: base.sameSite === 'none' ? 'none' : 'lax',
    maxAge: 10 * 60 * 1000,
  };
}
