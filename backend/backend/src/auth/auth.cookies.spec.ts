import { baseCookieOptions, DEFAULT_COOKIE_SAME_SITE } from './auth.cookies.js';
import type { ConfigService } from '@nestjs/config';

describe('auth cookie options', () => {
  const config = (values: Record<string, string>) =>
    ({
      get: (key: string) => values[key],
    }) as ConfigService;

  it('uses a browser-compatible local default and keeps the refresh cookie HttpOnly', () => {
    const options = baseCookieOptions(config({ NODE_ENV: 'development' }));

    expect(DEFAULT_COOKIE_SAME_SITE).toBe('lax');
    expect(options.sameSite).toBe('lax');
    expect(options.secure).toBe(false);
    expect(options.httpOnly).toBe(true);
    expect(options.path).toBe('/api/v1/auth');
  });

  it('requires secure cookies for production and cross-site deployments', () => {
    expect(
      baseCookieOptions(config({ NODE_ENV: 'production', COOKIE_SAME_SITE: 'lax' })).secure
    ).toBe(true);
    expect(
      baseCookieOptions(config({ NODE_ENV: 'development', COOKIE_SAME_SITE: 'none' })).secure
    ).toBe(true);
  });
});
