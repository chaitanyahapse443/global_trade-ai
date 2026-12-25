"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  createMockSession,
  fetchGatewaySession,
  loginWithGateway,
  logoutFromGateway,
  type LoginCredentials,
} from "@/lib/api/auth";
import {
  getApiMode,
  registerTokenRefreshListener,
  setInMemoryAccessToken,
} from "@/lib/api/client";
import type { DataMode, UserSession } from "@/lib/types/platform";

const MOCK_SESSION_STORAGE_KEY = "tradesphere_phase2_session";

interface AuthContextValue {
  session: UserSession | null;
  isLoading: boolean;
  apiMode: DataMode;
  signInWithMockPersona: (personaId: string) => void;
  signInWithGateway: (credentials: LoginCredentials) => Promise<void>;
  switchOrganization: (organizationId: string) => void;
  signOut: (reason?: "manual" | "expired") => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const apiMode = getApiMode();

  useEffect(() => {
    registerTokenRefreshListener((nextToken) => {
      setSession((prev) =>
        prev && !prev.isMockSession ? { ...prev, accessToken: nextToken } : prev,
      );
    });
    return () => registerTokenRefreshListener(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function hydrateSession() {
      try {
        if (apiMode === "mock") {
          const storedRaw = window.sessionStorage.getItem(
            MOCK_SESSION_STORAGE_KEY,
          );
          if (storedRaw) {
            const parsed = JSON.parse(storedRaw) as UserSession;
            if (parsed.isMockSession) {
              setSession(parsed);
            }
          }
          setIsLoading(false);
          return;
        }

        // In API mode, hydrate from HttpOnly refresh cookie + GET /auth/me
        window.sessionStorage.removeItem(MOCK_SESSION_STORAGE_KEY);
        const verified = await fetchGatewaySession(undefined, controller.signal);
        setSession(verified);
      } catch {
        setInMemoryAccessToken(undefined);
        setSession(null);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void hydrateSession();
    return () => controller.abort();
  }, [apiMode]);

  const signInWithMockPersona = useCallback((personaId: string) => {
    const nextSession = createMockSession(personaId);
    window.sessionStorage.setItem(
      MOCK_SESSION_STORAGE_KEY,
      JSON.stringify(nextSession),
    );
    setSession(nextSession);
  }, []);

  const signInWithGateway = useCallback(
    async (credentials: LoginCredentials) => {
      const nextSession = await loginWithGateway(credentials);
      setSession(nextSession);
    },
    [],
  );

  const switchOrganization = useCallback((organizationId: string) => {
    setSession((prev) => {
      if (!prev) return prev;
      const targetOrg = prev.organizations.find(
        (org) => org.id === organizationId,
      );
      if (!targetOrg) return prev;
      const updated = { ...prev, activeOrganization: targetOrg };
      if (updated.isMockSession) {
        window.sessionStorage.setItem(
          MOCK_SESSION_STORAGE_KEY,
          JSON.stringify(updated),
        );
      }
      return updated;
    });
  }, []);

  const signOut = useCallback(
    (reason: "manual" | "expired" = "manual") => {
      window.sessionStorage.removeItem(MOCK_SESSION_STORAGE_KEY);
      if (apiMode === "api") {
        void logoutFromGateway(session?.accessToken);
      }
      setInMemoryAccessToken(undefined);
      setSession(null);
      if (reason === "expired") {
        router.replace("/login?reason=session_expired");
      }
    },
    [apiMode, router, session?.accessToken],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isLoading,
      apiMode,
      signInWithMockPersona,
      signInWithGateway,
      switchOrganization,
      signOut,
    }),
    [
      session,
      isLoading,
      apiMode,
      signInWithMockPersona,
      signInWithGateway,
      switchOrganization,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
