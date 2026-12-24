import { UserStatus } from '@prisma/client';
import { RequestWithId } from '../middleware/request-id.middleware';

export interface JwtAccessPayload {
  sub: string; // user UUID
  sid: string; // session UUID
  typ: 'access';
  email: string;
  iss?: string;
  aud?: string | string[];
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  status: UserStatus;
  sessionId: string;
  emailVerifiedAt: Date | null;
  platformRoles: string[];
  platformPermissions: string[];
}

export interface TenantContext {
  organizationId: string;
  membershipId: string;
  roles: string[];
  permissions: string[];
}

export interface RequestWithAuth extends RequestWithId {
  user?: AuthenticatedUser;
  tenantContext?: TenantContext;
}
