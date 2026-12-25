import {
  apiRequest,
  getApiMode,
  refreshAccessTokenSingleFlight,
  setInMemoryAccessToken,
} from "@/lib/api/client";
import { getMockPersonaById } from "@/lib/auth/mock-session";
import type {
  OrganizationSummary,
  UserRole,
  UserSession,
} from "@/lib/types/platform";

export interface LoginCredentials {
  email: string;
  password: string;
}

interface BackendAuthUser {
  id: string;
  email: string;
  platformRoles?: string[];
  profile?: {
    firstName?: string;
    lastName?: string;
    displayName?: string;
  };
  memberships?: {
    organizationId: string;
    organizationName: string;
    roles?: string[];
    isDefault?: boolean;
  }[];
}

interface BackendAuthPayload {
  user: BackendAuthUser;
  tokens?: {
    accessToken?: string;
    expiresInSeconds?: number;
  };
}

function mapRolesToUserRole(
  membershipRoles: string[] = [],
  platformRoles: string[] = [],
): UserRole {
  if (platformRoles.includes("PLATFORM_ADMIN")) return "admin";
  if (
    membershipRoles.includes("ORG_SUPPLIER") ||
    membershipRoles.includes("SUPPLIER")
  ) {
    return "supplier";
  }
  return "buyer";
}

function buildInitials(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (name[0] ?? email[0] ?? "U").toUpperCase();
}

function adaptBackendSession(
  payload: BackendAuthPayload,
  overrideToken?: string,
): UserSession {
  const { user } = payload;
  const displayName =
    user.profile?.displayName ||
    [user.profile?.firstName, user.profile?.lastName].filter(Boolean).join(" ") ||
    user.email;

  const memberships = user.memberships ?? [];
  const organizations: OrganizationSummary[] = memberships.map((m) => ({
    id: m.organizationId,
    name: m.organizationName,
    role: mapRolesToUserRole(m.roles, user.platformRoles),
    verificationStatus: "pending_review",
    countryCode: "—",
  }));

  if (
    organizations.length === 0 &&
    user.platformRoles?.includes("PLATFORM_ADMIN")
  ) {
    organizations.push({
      id: "platform-admin",
      name: "Platform Administration",
      role: "admin",
      verificationStatus: "verified",
      countryCode: "—",
    });
  }

  const defaultMembership =
    memberships.find((m) => m.isDefault) ?? memberships[0];
  const activeOrganization =
    organizations.find((o) => o.id === defaultMembership?.organizationId) ??
    organizations[0];

  if (!activeOrganization) {
    throw new Error("No organization membership returned for this account.");
  }

  const accessToken = overrideToken ?? payload.tokens?.accessToken;
  setInMemoryAccessToken(accessToken);

  return {
    user: {
      id: user.id,
      name: displayName,
      email: user.email,
      initials: buildInitials(displayName, user.email),
    },
    organizations,
    activeOrganization,
    accessToken,
    isMockSession: false,
  };
}

/**
 * Authenticates against Member 1's POST /api/v1/auth/login endpoint.
 */
export async function loginWithGateway(
  credentials: LoginCredentials,
  signal?: AbortSignal,
): Promise<UserSession> {
  if (getApiMode() !== "api") {
    throw new Error(
      "Gateway authentication is inactive in mock mode. Use the Development Mock Session selector or set NEXT_PUBLIC_API_MODE=api.",
    );
  }

  const payload = await apiRequest<BackendAuthPayload>("/auth/login", {
    method: "POST",
    body: credentials,
    signal,
    skipAuthRefresh: true,
  });

  return adaptBackendSession(payload);
}

/**
 * Hydrates an active gateway session using cookie-based refresh + GET /auth/me.
 */
export async function fetchGatewaySession(
  token?: string,
  signal?: AbortSignal,
): Promise<UserSession> {
  const activeToken = token ?? (await refreshAccessTokenSingleFlight());
  if (!activeToken) {
    throw new Error("No active session.");
  }

  const payload = await apiRequest<BackendAuthPayload>("/auth/me", {
    method: "GET",
    token: activeToken,
    signal,
  });

  return adaptBackendSession(payload, activeToken);
}

export async function logoutFromGateway(token?: string): Promise<void> {
  if (getApiMode() !== "api") return;
  try {
    await apiRequest("/auth/logout", {
      method: "POST",
      token,
      skipAuthRefresh: true,
    });
  } finally {
    setInMemoryAccessToken(undefined);
  }
}

export function createMockSession(personaId: string): UserSession {
  const persona = getMockPersonaById(personaId);
  if (!persona) {
    throw new Error(`Unknown mock persona: ${personaId}`);
  }
  return persona.session;
}
