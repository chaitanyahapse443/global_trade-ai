import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedUser, RequestWithAuth, TenantContext } from '../auth/auth.types';

export const IS_PUBLIC_KEY = 'nbk:isPublic';
export const REQUIRED_PERMISSIONS_KEY = 'nbk:requiredPermissions';
export const REQUIRED_PLATFORM_ROLES_KEY = 'nbk:requiredPlatformRoles';
export const REQUIRE_ORG_CONTEXT_KEY = 'nbk:requireOrgContext';

/** Marks an endpoint as intentionally public (bypasses global JwtAuthGuard). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Declares permission codes required to access the endpoint (deny-by-default). */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);

/** Declares platform-scoped role codes required (e.g., PLATFORM_ADMIN, PLATFORM_VERIFIER). */
export const RequirePlatformRoles = (...roles: string[]) =>
  SetMetadata(REQUIRED_PLATFORM_ROLES_KEY, roles);

/** Marks an endpoint as requiring a verified active organization membership context. */
export const RequireOrgContext = () => SetMetadata(REQUIRE_ORG_CONTEXT_KEY, true);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const req = ctx.switchToHttp().getRequest<RequestWithAuth>();
    return req.user as AuthenticatedUser;
  },
);

export const CurrentOrg = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TenantContext => {
    const req = ctx.switchToHttp().getRequest<RequestWithAuth>();
    return req.tenantContext as TenantContext;
  },
);
