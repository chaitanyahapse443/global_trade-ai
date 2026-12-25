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
  hydrateGatewaySession,
  loginWithGateway,
  logoutGateway,
} from "@/src/api/auth";
import {
  getApiMode,
  registerTokenRefreshListener,
} from "@/src/api/client";
import { resetDemoState } from "@/src/api/modules";
import type { DataMode, UserSession } from "@/src/types/platform";

interface AuthContextValue {
  session: UserSession | null;
  isLoading: boolean;
  apiMode: DataMode;
  signInWithMockPersona: (personaId: string) => void;
  signInWithGateway: (email: string, password: string) => Promise<void>;
  switchOrganization: (orgId: string) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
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
    let active = true;
    async function hydrate() {
      try {
        if (apiMode === "api") {
          const restored = await hydrateGatewaySession();
          if (active) setSession(restored);
        }
      } catch {
        if (active) setSession(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, [apiMode]);

  const signInWithMockPersona = useCallback((personaId: string) => {
    setSession(createMockSession(personaId));
  }, []);

  const signInWithGateway = useCallback(
    async (email: string, password: string) => {
      const next = await loginWithGateway(email, password);
      setSession(next);
    },
    [],
  );

  const switchOrganization = useCallback((orgId: string) => {
    setSession((prev) => {
      if (!prev) return prev;
      const target = prev.organizations.find((o) => o.id === orgId);
      if (!target) return prev;
      return { ...prev, activeOrganization: target };
    });
  }, []);

  const signOut = useCallback(async () => {
    await logoutGateway(session?.accessToken);
    resetDemoState();
    setSession(null);
  }, [session?.accessToken]);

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
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
