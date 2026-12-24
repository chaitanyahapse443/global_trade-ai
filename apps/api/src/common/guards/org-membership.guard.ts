import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { MembershipStatus } from '@prisma/client';
import { ORGANIZATION_CONTEXT_HEADER } from '@nbk/contracts';
import { PrismaService } from '../../core/prisma/prisma.service';
import { RequestWithAuth } from '../auth/auth.types';
import { isUuid } from '../utils/crypto.util';

/**
 * Verifies active tenant membership and resolves org-scoped roles & permissions.
 *
 * Security invariants:
 * - X-Organization-Id is treated as UNTRUSTED selection input only.
 * - If BOTH :organizationId route param and X-Organization-Id header are supplied
 *   and disagree, the request is rejected (prevents header/path confusion).
 * - Cross-tenant non-members receive 403 Forbidden.
 */
@Injectable()
export class OrgMembershipGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithAuth>();
    if (!req.user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const paramOrgId =
      typeof req.params?.organizationId === 'string' ? req.params.organizationId.trim() : undefined;
    const headerRaw = req.headers[ORGANIZATION_CONTEXT_HEADER];
    const headerOrgId = typeof headerRaw === 'string' ? headerRaw.trim() : undefined;

    if (paramOrgId && headerOrgId && paramOrgId !== headerOrgId) {
      throw new BadRequestException(
        'Organization ID in URL does not match X-Organization-Id header.',
      );
    }

    const organizationId = paramOrgId ?? headerOrgId;
    if (!organizationId || !isUuid(organizationId)) {
      throw new BadRequestException('A valid organization UUID is required.');
    }

    const membership = await this.prisma.organizationMembership.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId: req.user.id,
        },
      },
      select: {
        id: true,
        status: true,
        organization: {
          select: {
            id: true,
            deletedAt: true,
            archivedAt: true,
          },
        },
        roles: {
          select: {
            role: {
              select: {
                code: true,
                rolePermissions: {
                  select: { permission: { select: { code: true } } },
                },
              },
            },
          },
        },
      },
    });

    if (
      !membership ||
      membership.status !== MembershipStatus.ACTIVE ||
      membership.organization.deletedAt ||
      membership.organization.archivedAt
    ) {
      throw new ForbiddenException('You do not have active membership in this organization.');
    }

    const roles: string[] = [];
    const permSet = new Set<string>();
    for (const mr of membership.roles) {
      roles.push(mr.role.code);
      for (const rp of mr.role.rolePermissions) {
        permSet.add(rp.permission.code);
      }
    }

    req.tenantContext = {
      organizationId: membership.organization.id,
      membershipId: membership.id,
      roles,
      permissions: [...permSet],
    };

    return true;
  }
}
