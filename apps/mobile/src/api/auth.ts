import {
  apiRequest,
  clearSecureRefreshToken,
  getApiMode,
  refreshAccessTokenSingleFlight,
  saveSecureRefreshToken,
  setInMemoryAccessToken,
} from "@/src/api/client";
import { MOCK_PERSONAS } from "@/src/fixtures/demo-data";
import type {
  OrganizationSummary,
  UserRole,
  UserSession,
} from "@/src/types/platform";

interface BackendAuthPayload {
  user: {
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
  };
  tokens?: {
    accessToken?: string;
    refreshToken?: string;
  };
}

function mapRole(roles: string[] = [], platformRoles: string[] = []): UserRole {
  if (platformRoles.includes("PLATFORM_ADMIN")) return "admin";
  if (roles.includes("ORG_SUPPLIER") || roles.includes("SUPPLIER")) {
    return "supplier";
  }
  return "buyer";
}

function adaptSession(
  payload: BackendAuthPayload,
  overrideAccessToken?: string,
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
    role: mapRole(m.roles, user.platformRoles),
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

  const def = memberships.find((m) => m.isDefault) ?? memberships[0];
  const activeOrganization =
    organizations.find((o) => o.id === def?.organizationId) ?? organizations[0];

  if (!activeOrganization) {
    throw new Error("No organization membership returned for this account.");
  }

  const accessToken = overrideAccessToken ?? payload.tokens?.accessToken;
  setInMemoryAccessToken(accessToken);

  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (displayName[0] ?? "U").toUpperCase();

  return {
    user: { id: user.id, name: displayName, email: user.email, initials },
    organizations,
    activeOrganization,
    accessToken,
    isMockSession: false,
  };
}

export async function loginWithGateway(
  email: string,
  password: string,
): Promise<UserSession> {
  if (getApiMode() !== "api") {
    throw new Error("API login is disabled in mock mode.");
  }
  const payload = await apiRequest<BackendAuthPayload>("/auth/login", {
    method: "POST",
    body: { email, password },
    skipAuthRefresh: true,
  });
  await saveSecureRefreshToken(payload.tokens?.refreshToken);
  return adaptSession(payload);
}

export async function hydrateGatewaySession(): Promise<UserSession> {
  const token = await refreshAccessTokenSingleFlight();
  if (!token) {
    throw new Error("No active session.");
  }
  const payload = await apiRequest<BackendAuthPayload>("/auth/me", {
    method: "GET",
    token,
  });
  return adaptSession(payload, token);
}

export async function logoutGateway(token?: string): Promise<void> {
  if (getApiMode() === "api") {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
        token,
        skipAuthRefresh: true,
      });
    } catch {
      // Ignore network errors during logout cleanup.
    }
  }
  await clearSecureRefreshToken();
  setInMemoryAccessToken(undefined);
}

export function createMockSession(personaId: string): UserSession {
  const found = MOCK_PERSONAS.find((p) => p.id === personaId);
  if (!found) throw new Error(`Unknown mock persona: ${personaId}`);
  return found.session;
}
