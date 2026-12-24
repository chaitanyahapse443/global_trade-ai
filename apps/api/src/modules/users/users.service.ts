import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import { AuthenticatedUser } from '../../common/auth/auth.types';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { RequestMeta } from '../auth/auth.service';
import { AdminUpdateUserStatusDto, UpdateProfileDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        status: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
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
      },
    });
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return {
      ...user,
      platformRoles: user.platformRoleAssignments.map((p) => p.role.code),
      platformRoleAssignments: undefined,
    };
  }

  async updateMyProfile(user: AuthenticatedUser, dto: UpdateProfileDto, meta: RequestMeta) {
    await this.prisma.$transaction(async (tx) => {
      await tx.userProfile.update({
        where: { userId: user.id },
        data: {
          ...(dto.firstName !== undefined ? { firstName: dto.firstName.trim() } : {}),
          ...(dto.lastName !== undefined ? { lastName: dto.lastName.trim() } : {}),
          ...(dto.displayName !== undefined ? { displayName: dto.displayName.trim() } : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
          ...(dto.jobTitle !== undefined ? { jobTitle: dto.jobTitle.trim() } : {}),
          ...(dto.locale !== undefined ? { locale: dto.locale.trim() } : {}),
          ...(dto.timezone !== undefined ? { timezone: dto.timezone.trim() } : {}),
        },
      });

      await this.audit.record(
        {
          actorUserId: user.id,
          action: 'user.profile_updated',
          entityType: 'user_profile',
          entityId: user.id,
          afterState: { updatedFields: Object.keys(dto) },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
    });

    return this.getMyProfile(user.id);
  }

  async adminUpdateStatus(
    actor: AuthenticatedUser,
    targetUserId: string,
    dto: AdminUpdateUserStatusDto,
    meta: RequestMeta,
  ) {
    if (dto.status === UserStatus.PENDING_VERIFICATION) {
      throw new BadRequestException('Cannot manually revert a user to PENDING_VERIFICATION.');
    }

    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, status: true },
      });
      if (!target) {
        throw new NotFoundException('User not found.');
      }

      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { status: dto.status },
        select: { id: true, email: true, status: true, updatedAt: true },
      });

      // Immediately revoke all sessions when suspending or deactivating
      if (dto.status === UserStatus.SUSPENDED || dto.status === UserStatus.DEACTIVATED) {
        await tx.refreshToken.updateMany({
          where: { userId: targetUserId, revokedAt: null },
          data: { revokedAt: now },
        });
      }

      await this.audit.record(
        {
          actorUserId: actor.id,
          action: 'admin.user_status_changed',
          entityType: 'user',
          entityId: targetUserId,
          beforeState: { status: target.status },
          afterState: { status: dto.status, reason: dto.reason ?? null },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return updated;
    });
  }
}
