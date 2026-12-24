import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UserStatus } from '@prisma/client';
import { JwtAccessPayload, RequestWithAuth } from '../auth/auth.types';
import { IS_PUBLIC_KEY } from '../decorators/auth.decorators';
import { PrismaService } from '../../core/prisma/prisma.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const req = context.switchToHttp().getRequest<RequestWithAuth>();
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication token is required.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('Authentication token is required.');
    }

    let payload: JwtAccessPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        issuer: this.config.get<string>('JWT_ISSUER', 'nbk-globaltrade-api'),
        audience: this.config.get<string>('JWT_AUDIENCE', 'nbk-globaltrade-clients'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token.');
    }

    if (payload.typ !== 'access' || !payload.sub || !payload.sid) {
      throw new UnauthorizedException('Invalid authentication token claims.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        status: true,
        emailVerifiedAt: true,
        deletedAt: true,
        archivedAt: true,
        platformRoleAssignments: {
          where: { revokedAt: null },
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

    if (!user || user.deletedAt || user.archivedAt) {
      throw new UnauthorizedException('Account is unavailable.');
    }

    if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DEACTIVATED) {
      throw new ForbiddenException('Account is suspended or deactivated.');
    }

    // Ensure session still has at least one unrevoked, unexpired refresh token
    const activeSession = await this.prisma.refreshToken.findFirst({
      where: {
        userId: user.id,
        sessionId: payload.sid,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    if (!activeSession) {
      throw new UnauthorizedException('Session has been revoked or expired.');
    }

    const platformRoles: string[] = [];
    const platformPermSet = new Set<string>();
    for (const assignment of user.platformRoleAssignments) {
      platformRoles.push(assignment.role.code);
      for (const rp of assignment.role.rolePermissions) {
        platformPermSet.add(rp.permission.code);
      }
    }

    req.user = {
      id: user.id,
      email: user.email,
      status: user.status,
      sessionId: payload.sid,
      emailVerifiedAt: user.emailVerifiedAt,
      platformRoles,
      platformPermissions: [...platformPermSet],
    };

    return true;
  }
}
