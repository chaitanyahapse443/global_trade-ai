import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';

describe('PermissionsGuard', () => {
  const makeContext = (req: Record<string, unknown>) =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => req }),
    }) as unknown as ExecutionContext;

  it('allows access when required permission is granted via tenant context', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['product:create']),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);
    const ctx = makeContext({
      user: { platformPermissions: [] },
      tenantContext: { permissions: ['product:create', 'product:read'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('denies access with 403 when permission is missing', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['product:publish']),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);
    const ctx = makeContext({
      user: { platformPermissions: [] },
      tenantContext: { permissions: ['product:read'] },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('denies access with 401 when unauthenticated', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['org:read']),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);
    expect(() => guard.canActivate(makeContext({}))).toThrow(UnauthorizedException);
  });
});
