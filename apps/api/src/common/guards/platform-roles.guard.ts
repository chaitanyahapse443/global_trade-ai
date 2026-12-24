import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RequestWithAuth } from '../auth/auth.types';
import { REQUIRED_PLATFORM_ROLES_KEY } from '../decorators/auth.decorators';

@Injectable()
export class PlatformRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      REQUIRED_PLATFORM_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<RequestWithAuth>();
    if (!req.user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const hasRole = requiredRoles.some((role) => req.user!.platformRoles.includes(role));
    if (!hasRole) {
      throw new ForbiddenException('Platform-level authorization is required.');
    }

    return true;
  }
}
