import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Res,
  Req,
  HttpCode,
  HttpStatus,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiCookieAuth,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { REFRESH_COOKIE, assertTrustedBrowserOrigin } from './auth.cookies.js';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { User } from '../db/schema.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ResendVerificationDto } from './dto/resend-verification.dto.js';
import { Throttle } from '@nestjs/throttler';
import { GoogleOAuthService } from './google-oauth.service.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly googleOAuthService: GoogleOAuthService,
    private readonly configService: ConfigService,
  ) {}

  // GET /api/v1/auth/google
@Public()
@Get('google')
@Throttle({ default: { ttl: 60000, limit: 10 } })
@ApiOperation({ summary: 'Start Google OAuth login' })
googleLogin(@Res() res: Response) {
  return this.googleOAuthService.start(res);
}

// GET /api/v1/auth/google/callback
@Public()
@Get('google/callback')
@Throttle({ default: { ttl: 60000, limit: 10 } })
@ApiOperation({ summary: 'Google OAuth callback' })
async googleCallback(
  @Req() req: Request,
  @Res() res: Response,
  @Query('code') code: string,
  @Query('state') state: string,
) {
  return this.googleOAuthService.callback(req, res, code, state);
}

  // POST /api/auth/register
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // POST /api/v1/auth/verify-email  { token, password }
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify email address (needs the sign-up password) and auto-login',
  })
  async verifyEmail(
    @Body() dto: VerifyEmailDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.verifyEmail(dto.token, dto.password, res);
  }

  @Throttle({ default: { ttl: 60000, limit: 3 } })
  @Public()
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend an email verification link' })
  async resendVerification(@Body() dto: ResendVerificationDto) {
    return this.authService.resendVerification(dto.email);
  }

  // POST /api/auth/login
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login and receive access + refresh tokens' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.login(dto, res);
  }

  // POST /api/auth/refresh
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Refresh access token using refresh token cookie' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    try {
      assertTrustedBrowserOrigin(req.headers.origin, this.configService);
    } catch {
      throw new ForbiddenException('Untrusted request origin');
    }
    const cookies = req.cookies as Record<string, string>;
    const refreshToken = cookies?.[REFRESH_COOKIE];
    return this.authService.refresh(refreshToken, res);
  }

    // POST /api/v1/auth/logout
  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Logout and invalidate refresh token' })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    try {
      assertTrustedBrowserOrigin(req.headers.origin, this.configService);
    } catch {
      throw new ForbiddenException('Untrusted request origin');
    }
    const cookies = req.cookies as Record<string, string> | undefined;
    return this.authService.logout(cookies?.[REFRESH_COOKIE], res);
  }

  // GET /api/auth/me
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user' })
  me(@CurrentUser() user: User) {
    return {
      user: this.authService.toPublicUser(user),
    };
  }

  // POST /api/auth/forgot-password
  @Throttle({ default: { ttl: 60000, limit: 3 } })
  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a password reset email' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  // POST /api/auth/reset-password
  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using token from email' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.password);
  }
}
