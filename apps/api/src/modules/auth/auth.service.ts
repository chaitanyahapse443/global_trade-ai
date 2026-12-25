import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { MembershipStatus, UserStatus } from '@prisma/client';
import { AuthenticatedUser, JwtAccessPayload } from '../../common/auth/auth.types';
import {
  generateOpaqueToken,
  normalizeEmail,
  sha256Hex,
} from '../../common/utils/crypto.util';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { EMAIL_SENDER_PORT, EmailSenderPort } from '../../integrations/email/email.port';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { PasswordService } from './password.service';

export interface RequestMeta {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface IssuedTokenPair {
  tokenType: 'Bearer';
  accessToken: string;
  expiresInSeconds: number;
  refreshToken: string;
  refreshExpiresAt: string;
  sessionId: string;
}

@Injectable()
export class AuthService {
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlSeconds: number;
  private readonly verificationTtlSeconds: number;
  private readonly resetTtlSeconds: number;
  private readonly maxFailedAttempts: number;
  private readonly lockoutSeconds: number;
  private readonly jwtSecret: string;
  private readonly jwtIssuer: string;
  private readonly jwtAudience: string;
  private readonly publicWebUrl: string;
  private readonly registrationMode: 'open' | 'allowlist' | 'disabled';
  private readonly allowedEmails: Set<string>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
    @Inject(EMAIL_SENDER_PORT) private readonly emailSender: EmailSenderPort,
    config: ConfigService,
  ) {
    this.accessTtlSeconds = config.get<number>('JWT_ACCESS_TTL_SECONDS', 900);
    this.refreshTtlSeconds = config.get<number>('JWT_REFRESH_TTL_SECONDS', 604800);
    this.verificationTtlSeconds = config.get<number>('EMAIL_VERIFICATION_TTL_SECONDS', 86400);
    this.resetTtlSeconds = config.get<number>('PASSWORD_RESET_TTL_SECONDS', 3600);
    this.maxFailedAttempts = config.get<number>('AUTH_MAX_FAILED_LOGIN_ATTEMPTS', 5);
    this.lockoutSeconds = config.get<number>('AUTH_LOCKOUT_SECONDS', 900);
    this.jwtSecret = config.getOrThrow<string>('JWT_ACCESS_SECRET');
    this.jwtIssuer = config.get<string>('JWT_ISSUER', 'nbk-globaltrade-api');
    this.jwtAudience = config.get<string>('JWT_AUDIENCE', 'nbk-globaltrade-clients');
    this.publicWebUrl = config.get<string>('APP_PUBLIC_WEB_URL', 'http://localhost:3001');
    this.registrationMode = config.get<'open' | 'allowlist' | 'disabled'>(
      'AUTH_REGISTRATION_MODE',
      'open',
    );
    this.allowedEmails = new Set(config.get<string[]>('AUTH_REGISTRATION_ALLOWED_EMAILS', []));
  }

  async register(dto: RegisterDto, meta: RequestMeta): Promise<{ message: string }> {
    const email = normalizeEmail(dto.email);

    if (this.registrationMode === 'disabled') {
      throw new ForbiddenException('Public registration is disabled in this environment.');
    }
    if (this.registrationMode === 'allowlist' && !this.allowedEmails.has(email)) {
      throw new ForbiddenException(
        'Registration in shared development is restricted to authorized team accounts.',
      );
    }

    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, status: true },
    });

    // Prevent user enumeration: return the same generic success message
    if (existing) {
      await this.audit.record({
        action: 'auth.register_duplicate_attempt',
        entityType: 'user',
        entityId: existing.id,
        requestId: meta.requestId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      return {
        message: 'If the email is eligible, a verification link has been sent.',
      };
    }

    const passwordHash = await this.passwordService.hash(dto.password);
    const rawVerificationToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawVerificationToken);
    const expiresAt = new Date(Date.now() + this.verificationTtlSeconds * 1000);

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          status: UserStatus.PENDING_VERIFICATION,
          profile: {
            create: {
              firstName: dto.firstName.trim(),
              lastName: dto.lastName.trim(),
              displayName: `${dto.firstName.trim()} ${dto.lastName.trim()}`.trim(),
              phone: dto.phone?.trim() ?? null,
              jobTitle: dto.jobTitle?.trim() ?? null,
            },
          },
          emailVerificationTokens: {
            create: {
              email,
              tokenHash,
              expiresAt,
            },
          },
        },
        select: { id: true, email: true },
      });

      await this.audit.record(
        {
          actorUserId: created.id,
          action: 'auth.registered',
          entityType: 'user',
          entityId: created.id,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return created;
    });

    const verifyUrl = `${this.publicWebUrl}/verify-email?token=${encodeURIComponent(rawVerificationToken)}`;
    try {
      await this.emailSender.send({
        to: user.email,
        subject: 'Verify your NBK GlobalTrade.ai account',
        text: `Welcome to NBK GlobalTrade.ai.\n\nVerify your email using this link (expires in ${Math.round(this.verificationTtlSeconds / 3600)} hours):\n${verifyUrl}\n\nVerification token: ${rawVerificationToken}`,
      });
    } catch (error) {
      // Remove undelivered token so no dead token sits in DB; user can safely retry via resend-verification.
      await this.prisma.emailVerificationToken.deleteMany({
        where: { userId: user.id, tokenHash },
      });
      await this.audit.record({
        actorUserId: user.id,
        action: 'auth.verification_email_failed',
        entityType: 'user',
        entityId: user.id,
        requestId: meta.requestId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw error;
    }

    return {
      message: 'If the email is eligible, a verification link has been sent.',
    };
  }

  async verifyEmail(rawToken: string, meta: RequestMeta): Promise<{ message: string }> {
    const tokenHash = sha256Hex(rawToken.trim());
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      const record = await tx.emailVerificationToken.findUnique({
        where: { tokenHash },
        select: { id: true, userId: true, email: true, expiresAt: true, consumedAt: true },
      });

      if (!record) {
        throw new BadRequestException('Invalid verification token.');
      }
      if (record.consumedAt) {
        throw new BadRequestException('Verification token has already been used.');
      }
      if (record.expiresAt <= now) {
        throw new BadRequestException('Verification token has expired.');
      }

      // Atomic single-use claim prevents concurrent token replay
      const claimed = await tx.emailVerificationToken.updateMany({
        where: { id: record.id, consumedAt: null },
        data: { consumedAt: now },
      });
      if (claimed.count !== 1) {
        throw new BadRequestException('Verification token has already been used.');
      }

      const user = await tx.user.findUnique({
        where: { id: record.userId },
        select: { id: true, status: true },
      });
      if (!user) {
        throw new BadRequestException('Invalid verification token.');
      }

      await tx.user.update({
        where: { id: record.userId },
        data: {
          emailVerifiedAt: now,
          ...(user.status === UserStatus.PENDING_VERIFICATION
            ? { status: UserStatus.ACTIVE }
            : {}),
        },
      });

      // Invalidate any other outstanding verification tokens for this user
      await tx.emailVerificationToken.updateMany({
        where: { userId: record.userId, consumedAt: null },
        data: { consumedAt: now },
      });

      await this.audit.record(
        {
          actorUserId: record.userId,
          action: 'auth.email_verified',
          entityType: 'user',
          entityId: record.userId,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
    });

    return { message: 'Email address verified successfully.' };
  }

  async resendVerification(rawEmail: string, meta: RequestMeta): Promise<{ message: string }> {
    const email = normalizeEmail(rawEmail);
    const generic = {
      message: 'If the account exists and requires verification, a new link has been sent.',
    };

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true, emailVerifiedAt: true, deletedAt: true },
    });

    if (!user || user.deletedAt || user.emailVerifiedAt || user.status !== UserStatus.PENDING_VERIFICATION) {
      return generic;
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.verificationTtlSeconds * 1000);

    // Insert new token FIRST without invalidating prior usable tokens until SMTP succeeds.
    const createdToken = await this.prisma.emailVerificationToken.create({
      data: { userId: user.id, email: user.email, tokenHash, expiresAt },
      select: { id: true },
    });

    const verifyUrl = `${this.publicWebUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
    try {
      await this.emailSender.send({
        to: user.email,
        subject: 'Verify your NBK GlobalTrade.ai account',
        text: `Verify your email using this link:\n${verifyUrl}\n\nVerification token: ${rawToken}`,
      });
    } catch (error) {
      await this.prisma.emailVerificationToken.deleteMany({ where: { id: createdToken.id } });
      await this.audit.record({
        actorUserId: user.id,
        action: 'auth.verification_resend_email_failed',
        entityType: 'user',
        entityId: user.id,
        requestId: meta.requestId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw error;
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.updateMany({
        where: { userId: user.id, consumedAt: null, id: { not: createdToken.id } },
        data: { consumedAt: now },
      });
      await this.audit.record(
        {
          actorUserId: user.id,
          action: 'auth.verification_resent',
          entityType: 'user',
          entityId: user.id,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
    });

    return generic;
  }

  async login(
    dto: LoginDto,
    meta: RequestMeta,
  ): Promise<{ user: Record<string, unknown>; tokens: IssuedTokenPair }> {
    const email = normalizeEmail(dto.email);
    const now = new Date();

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        status: true,
        emailVerifiedAt: true,
        failedLoginAttempts: true,
        lockedUntil: true,
        deletedAt: true,
        archivedAt: true,
      },
    });

    if (!user || user.deletedAt || user.archivedAt) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (user.lockedUntil && user.lockedUntil > now) {
      throw new ForbiddenException('Account is temporarily locked due to repeated failed attempts.');
    }

    const passwordValid = await this.passwordService.verify(user.passwordHash, dto.password);
    if (!passwordValid) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= this.maxFailedAttempts;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: shouldLock ? 0 : nextAttempts,
          lockedUntil: shouldLock ? new Date(now.getTime() + this.lockoutSeconds * 1000) : null,
        },
      });
      await this.audit.record({
        actorUserId: user.id,
        action: shouldLock ? 'auth.account_locked' : 'auth.login_failed',
        entityType: 'user',
        entityId: user.id,
        requestId: meta.requestId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DEACTIVATED) {
      throw new ForbiddenException('Account is suspended or deactivated.');
    }

    if (user.status === UserStatus.PENDING_VERIFICATION || !user.emailVerifiedAt) {
      throw new ForbiddenException('Please verify your email address before signing in.');
    }

    const sessionId = randomUUID();
    const tokens = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
          lastLoginAt: now,
        },
      });

      const pair = await this.issueSessionTokens(tx, user.id, user.email, sessionId, {
        ...meta,
        deviceInfo: dto.deviceInfo,
      });

      await this.audit.record(
        {
          actorUserId: user.id,
          action: 'auth.login_succeeded',
          entityType: 'session',
          entityId: sessionId,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return pair;
    });

    const userSummary = await this.getMe(user.id);
    return { user: userSummary, tokens };
  }

  async refresh(rawRefreshToken: string | undefined, meta: RequestMeta): Promise<IssuedTokenPair> {
    if (!rawRefreshToken || rawRefreshToken.trim().length < 20) {
      throw new UnauthorizedException('Refresh token is required.');
    }

    const tokenHash = sha256Hex(rawRefreshToken.trim());
    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.refreshToken.findUnique({
        where: { tokenHash },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              status: true,
              deletedAt: true,
              archivedAt: true,
            },
          },
        },
      });

      if (!existing) {
        throw new UnauthorizedException('Invalid refresh token.');
      }

      // Reuse detection: revoked token presented again => compromise assumed, revoke entire session family!
      if (existing.revokedAt) {
        await tx.refreshToken.updateMany({
          where: { sessionId: existing.sessionId, revokedAt: null },
          data: { revokedAt: now },
        });
        await this.audit.record(
          {
            actorUserId: existing.userId,
            action: 'auth.refresh_reuse_detected',
            entityType: 'session',
            entityId: existing.sessionId,
            requestId: meta.requestId,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
          },
          tx,
        );
        return { error: 'REUSED' as const };
      }

      if (existing.expiresAt <= now) {
        await tx.refreshToken.update({
          where: { id: existing.id },
          data: { revokedAt: now },
        });
        return { error: 'EXPIRED' as const };
      }

      if (
        !existing.user ||
        existing.user.deletedAt ||
        existing.user.archivedAt ||
        existing.user.status === UserStatus.SUSPENDED ||
        existing.user.status === UserStatus.DEACTIVATED
      ) {
        await tx.refreshToken.updateMany({
          where: { userId: existing.userId, revokedAt: null },
          data: { revokedAt: now },
        });
        return { error: 'ACCOUNT_DISABLED' as const };
      }

      // Atomic rotation claim
      const nextRawToken = generateOpaqueToken(48);
      const nextTokenHash = sha256Hex(nextRawToken);
      const nextExpiresAt = new Date(now.getTime() + this.refreshTtlSeconds * 1000);

      const newTokenRecord = await tx.refreshToken.create({
        data: {
          userId: existing.userId,
          sessionId: existing.sessionId,
          tokenHash: nextTokenHash,
          deviceInfo: existing.deviceInfo,
          ipAddress: meta.ipAddress ?? existing.ipAddress,
          userAgent: meta.userAgent?.slice(0, 512) ?? existing.userAgent,
          expiresAt: nextExpiresAt,
        },
        select: { id: true },
      });

      const claimed = await tx.refreshToken.updateMany({
        where: { id: existing.id, revokedAt: null },
        data: { revokedAt: now, replacedByTokenId: newTokenRecord.id },
      });

      if (claimed.count !== 1) {
        await tx.refreshToken.updateMany({
          where: { sessionId: existing.sessionId, revokedAt: null },
          data: { revokedAt: now },
        });
        return { error: 'REUSED' as const };
      }

      const accessToken = await this.signAccessToken(
        existing.user.id,
        existing.sessionId,
        existing.user.email,
      );

      return {
        error: null,
        pair: {
          tokenType: 'Bearer' as const,
          accessToken,
          expiresInSeconds: this.accessTtlSeconds,
          refreshToken: nextRawToken,
          refreshExpiresAt: nextExpiresAt.toISOString(),
          sessionId: existing.sessionId,
        },
      };
    });

    if (result.error === 'REUSED') {
      throw new UnauthorizedException('Refresh token reuse detected; session revoked.');
    }
    if (result.error === 'EXPIRED') {
      throw new UnauthorizedException('Refresh token has expired.');
    }
    if (result.error === 'ACCOUNT_DISABLED') {
      throw new ForbiddenException('Account is suspended or deactivated.');
    }

    return result.pair;
  }

  async logout(user: AuthenticatedUser, meta: RequestMeta): Promise<{ message: string }> {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.updateMany({
        where: { userId: user.id, sessionId: user.sessionId, revokedAt: null },
        data: { revokedAt: now },
      });
      await this.audit.record(
        {
          actorUserId: user.id,
          action: 'auth.logout',
          entityType: 'session',
          entityId: user.sessionId,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
    });
    return { message: 'Signed out successfully.' };
  }

  async logoutAll(user: AuthenticatedUser, meta: RequestMeta): Promise<{ revokedCount: number }> {
    const now = new Date();
    const count = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      });
      await this.audit.record(
        {
          actorUserId: user.id,
          action: 'auth.logout_all',
          entityType: 'user',
          entityId: user.id,
          afterState: { revokedCount: updated.count },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
      return updated.count;
    });
    return { revokedCount: count };
  }

  async forgotPassword(rawEmail: string, meta: RequestMeta): Promise<{ message: string }> {
    const email = normalizeEmail(rawEmail);
    const generic = {
      message: 'If an eligible account exists for that email, a password reset link has been sent.',
    };

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true, deletedAt: true, archivedAt: true },
    });

    if (
      !user ||
      user.deletedAt ||
      user.archivedAt ||
      user.status === UserStatus.SUSPENDED ||
      user.status === UserStatus.DEACTIVATED
    ) {
      return generic;
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.resetTtlSeconds * 1000);

    // Create new token WITHOUT invalidating prior usable tokens until SMTP delivery succeeds.
    const createdReset = await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        requestedIp: meta.ipAddress ?? null,
        expiresAt,
      },
      select: { id: true },
    });

    const resetUrl = `${this.publicWebUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
    try {
      await this.emailSender.send({
        to: user.email,
        subject: 'Reset your NBK GlobalTrade.ai password',
        text: `Use this link to reset your password (expires in ${Math.round(this.resetTtlSeconds / 60)} minutes):\n${resetUrl}\n\nReset token: ${rawToken}\n\nIf you did not request this, you can safely ignore this email.`,
      });
    } catch (error) {
      await this.prisma.passwordResetToken.deleteMany({ where: { id: createdReset.id } });
      await this.audit.record({
        actorUserId: user.id,
        action: 'auth.password_reset_email_failed',
        entityType: 'user',
        entityId: user.id,
        requestId: meta.requestId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw error;
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, consumedAt: null, id: { not: createdReset.id } },
        data: { consumedAt: now },
      });
      await this.audit.record(
        {
          actorUserId: user.id,
          action: 'auth.password_reset_requested',
          entityType: 'user',
          entityId: user.id,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
    });

    return generic;
  }

  async resetPassword(dto: ResetPasswordDto, meta: RequestMeta): Promise<{ message: string }> {
    const tokenHash = sha256Hex(dto.token.trim());
    const now = new Date();
    const newPasswordHash = await this.passwordService.hash(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      const record = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
        select: { id: true, userId: true, expiresAt: true, consumedAt: true },
      });

      if (!record) {
        throw new BadRequestException('Invalid password reset token.');
      }
      if (record.consumedAt) {
        throw new BadRequestException('Password reset token has already been used.');
      }
      if (record.expiresAt <= now) {
        throw new BadRequestException('Password reset token has expired.');
      }

      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, consumedAt: null },
        data: { consumedAt: now },
      });
      if (claimed.count !== 1) {
        throw new BadRequestException('Password reset token has already been used.');
      }

      await tx.user.update({
        where: { id: record.userId },
        data: {
          passwordHash: newPasswordHash,
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });

      // Revoke all existing sessions after password reset
      await tx.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: now },
      });

      await tx.passwordResetToken.updateMany({
        where: { userId: record.userId, consumedAt: null },
        data: { consumedAt: now },
      });

      await this.audit.record(
        {
          actorUserId: record.userId,
          action: 'auth.password_reset_completed',
          entityType: 'user',
          entityId: record.userId,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
    });

    return { message: 'Password reset successfully. Please sign in with your new password.' };
  }

  async changePassword(
    authUser: AuthenticatedUser,
    dto: ChangePasswordDto,
    meta: RequestMeta,
  ): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, passwordHash: true },
    });
    if (!user) {
      throw new UnauthorizedException('Account unavailable.');
    }

    const validCurrent = await this.passwordService.verify(user.passwordHash, dto.currentPassword);
    if (!validCurrent) {
      throw new BadRequestException('Current password is incorrect.');
    }

    const newHash = await this.passwordService.hash(dto.newPassword);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });

      // Revoke all OTHER sessions (keep current session alive)
      await tx.refreshToken.updateMany({
        where: { userId: user.id, sessionId: { not: authUser.sessionId }, revokedAt: null },
        data: { revokedAt: now },
      });

      await this.audit.record(
        {
          actorUserId: user.id,
          action: 'auth.password_changed',
          entityType: 'user',
          entityId: user.id,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
    });

    return { message: 'Password updated successfully.' };
  }

  async getMe(userId: string): Promise<Record<string, unknown>> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        status: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        profile: {
          select: {
            firstName: true,
            lastName: true,
            displayName: true,
            phone: true,
            jobTitle: true,
            locale: true,
            timezone: true,
            avatarFileId: true,
          },
        },
        platformRoleAssignments: {
          where: { revokedAt: null },
          select: { role: { select: { code: true } } },
        },
        memberships: {
          where: {
            status: MembershipStatus.ACTIVE,
            organization: { deletedAt: null, archivedAt: null },
          },
          select: {
            id: true,
            isDefault: true,
            organization: {
              select: {
                id: true,
                legalName: true,
                tradeName: true,
                slug: true,
                isBuyer: true,
                isSupplier: true,
                verificationStatus: true,
              },
            },
            roles: {
              select: { role: { select: { code: true } } },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Account not found.');
    }

    return {
      id: user.id,
      email: user.email,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      profile: user.profile,
      platformRoles: user.platformRoleAssignments.map((p) => p.role.code),
      memberships: user.memberships.map((m) => ({
        membershipId: m.id,
        organizationId: m.organization.id,
        organizationName: m.organization.legalName,
        tradeName: m.organization.tradeName,
        slug: m.organization.slug,
        isBuyer: m.organization.isBuyer,
        isSupplier: m.organization.isSupplier,
        verificationStatus: m.organization.verificationStatus,
        isDefault: m.isDefault,
        roles: m.roles.map((r) => r.role.code),
      })),
    };
  }

  private async issueSessionTokens(
    tx: Parameters<Parameters<PrismaService['$transaction']>[0]>[0],
    userId: string,
    email: string,
    sessionId: string,
    meta: RequestMeta & { deviceInfo?: string },
  ): Promise<IssuedTokenPair> {
    const rawRefreshToken = generateOpaqueToken(48);
    const tokenHash = sha256Hex(rawRefreshToken);
    const refreshExpiresAt = new Date(Date.now() + this.refreshTtlSeconds * 1000);

    await tx.refreshToken.create({
      data: {
        userId,
        sessionId,
        tokenHash,
        deviceInfo: meta.deviceInfo?.slice(0, 255) ?? null,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent?.slice(0, 512) ?? null,
        expiresAt: refreshExpiresAt,
      },
    });

    const accessToken = await this.signAccessToken(userId, sessionId, email);

    return {
      tokenType: 'Bearer',
      accessToken,
      expiresInSeconds: this.accessTtlSeconds,
      refreshToken: rawRefreshToken,
      refreshExpiresAt: refreshExpiresAt.toISOString(),
      sessionId,
    };
  }

  private async signAccessToken(userId: string, sessionId: string, email: string): Promise<string> {
    const payload: JwtAccessPayload = {
      sub: userId,
      sid: sessionId,
      typ: 'access',
      email,
    };
    return this.jwtService.signAsync(payload, {
      secret: this.jwtSecret,
      issuer: this.jwtIssuer,
      audience: this.jwtAudience,
      expiresIn: this.accessTtlSeconds,
    });
  }
}
