import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { AuthenticatedUser, RequestWithAuth } from '../../common/auth/auth.types';
import { CurrentUser, Public } from '../../common/decorators/auth.decorators';
import { AuthService, IssuedTokenPair, RequestMeta } from './auth.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  LogoutDto,
  RefreshTokenDto,
  RegisterDto,
  ResendVerificationDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/auth.dto';

function extractMeta(req: RequestWithAuth): RequestMeta {
  return {
    requestId: req.requestId,
    ipAddress: req.ip,
    userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
  };
}

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  private readonly cookieEnabled: boolean;
  private readonly cookieName: string;
  private readonly cookieSecure: boolean;
  private readonly cookieSameSite: 'lax' | 'strict' | 'none';
  private readonly refreshTtlMs: number;
  private readonly cookiePath: string;
  private readonly trustedOrigins: Set<string>;

  constructor(
    private readonly authService: AuthService,
    config: ConfigService,
  ) {
    this.cookieEnabled = config.get<boolean>('AUTH_REFRESH_COOKIE_ENABLED', true);
    this.cookieName = config.get<string>('AUTH_REFRESH_COOKIE_NAME', 'nbk_refresh_token');
    this.cookieSecure = config.get<boolean>('AUTH_COOKIE_SECURE', false);
    this.cookieSameSite = config.get<'lax' | 'strict' | 'none'>('AUTH_COOKIE_SAME_SITE', 'lax');
    this.refreshTtlMs = config.get<number>('JWT_REFRESH_TTL_SECONDS', 604800) * 1000;
    const prefix = config.get<string>('API_GLOBAL_PREFIX', 'api/v1');
    this.cookiePath = `/${prefix}/auth`;

    const allowed = config.get<string[]>('CORS_ALLOWED_ORIGINS', []);
    const webUrl = config.get<string>('APP_PUBLIC_WEB_URL', '');
    this.trustedOrigins = new Set(allowed.map((o) => o.replace(/\/$/, '')));
    if (webUrl) {
      try {
        this.trustedOrigins.add(new URL(webUrl).origin);
      } catch {
        // Ignore invalid optional URL (already validated by env schema)
      }
    }
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('register')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Register a new user account (sends verification email)' })
  @ApiResponse({ status: 202, description: 'Generic acceptance (prevents user enumeration).' })
  register(@Body() dto: RegisterDto, @Req() req: RequestWithAuth) {
    return this.authService.register(dto, extractMeta(req));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify email address using single-use verification token' })
  verifyEmail(@Body() dto: VerifyEmailDto, @Req() req: RequestWithAuth) {
    return this.authService.verifyEmail(dto.token, extractMeta(req));
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('resend-verification')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Resend email verification link (enumeration-safe)' })
  resendVerification(@Body() dto: ResendVerificationDto, @Req() req: RequestWithAuth) {
    return this.authService.resendVerification(dto.email, extractMeta(req));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with email/password and issue token pair' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, extractMeta(req));
    this.setRefreshCookie(res, result.tokens);
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a new access token' })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookies = (req as unknown as { cookies?: Record<string, string> }).cookies;
    const usingCookie = !dto.refreshToken && Boolean(cookies?.[this.cookieName]);
    if (usingCookie) {
      this.assertTrustedCsrfOrigin(req);
    }
    const rawToken = dto.refreshToken ?? cookies?.[this.cookieName];
    const tokens = await this.authService.refresh(rawToken, extractMeta(req));
    this.setRefreshCookie(res, tokens);
    return { tokens };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('bearer-jwt')
  @ApiOperation({ summary: 'Revoke the current session' })
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() _dto: LogoutDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.clearRefreshCookie(res);
    return this.authService.logout(user, extractMeta(req));
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('bearer-jwt')
  @ApiOperation({ summary: 'Revoke all active sessions for the current user' })
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.clearRefreshCookie(res);
    return this.authService.logoutAll(user, extractMeta(req));
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Request a password reset email (enumeration-safe)' })
  forgotPassword(@Body() dto: ForgotPasswordDto, @Req() req: RequestWithAuth) {
    return this.authService.forgotPassword(dto.email, extractMeta(req));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using single-use token (revokes all sessions)' })
  resetPassword(@Body() dto: ResetPasswordDto, @Req() req: RequestWithAuth) {
    return this.authService.resetPassword(dto, extractMeta(req));
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('bearer-jwt')
  @ApiOperation({ summary: 'Change password for authenticated user (revokes other sessions)' })
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.authService.changePassword(user, dto, extractMeta(req));
  }

  @Get('me')
  @ApiBearerAuth('bearer-jwt')
  @ApiOperation({ summary: 'Return authenticated user summary, platform roles, and memberships' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getMe(user.id);
  }

  private setRefreshCookie(res: Response, tokens: IssuedTokenPair): void {
    if (!this.cookieEnabled) return;
    res.cookie(this.cookieName, tokens.refreshToken, {
      httpOnly: true,
      secure: this.cookieSecure,
      sameSite: this.cookieSameSite,
      path: this.cookiePath,
      maxAge: this.refreshTtlMs,
    });
  }

  private clearRefreshCookie(res: Response): void {
    if (!this.cookieEnabled) return;
    res.clearCookie(this.cookieName, {
      httpOnly: true,
      secure: this.cookieSecure,
      sameSite: this.cookieSameSite,
      path: this.cookiePath,
    });
  }

  /**
   * CSRF defense for cookie-authenticated token refresh:
   * Reject cross-site Fetch Metadata and require Origin (or Referer origin)
   * to match explicitly configured trusted origins.
   */
  private assertTrustedCsrfOrigin(req: RequestWithAuth): void {
    const secFetchSite = req.headers['sec-fetch-site'];
    if (typeof secFetchSite === 'string' && secFetchSite.toLowerCase() === 'cross-site') {
      throw new ForbiddenException('Cross-site cookie refresh request blocked.');
    }

    const originHeader = req.headers.origin;
    const refererHeader = req.headers.referer;
    let candidateOrigin: string | null = null;

    if (typeof originHeader === 'string' && originHeader.trim().length > 0) {
      candidateOrigin = originHeader.trim().replace(/\/$/, '');
    } else if (typeof refererHeader === 'string' && refererHeader.trim().length > 0) {
      try {
        candidateOrigin = new URL(refererHeader).origin;
      } catch {
        candidateOrigin = null;
      }
    }

    if (!candidateOrigin || !this.trustedOrigins.has(candidateOrigin)) {
      throw new ForbiddenException('Untrusted or missing origin for cookie-based refresh.');
    }
  }
}
