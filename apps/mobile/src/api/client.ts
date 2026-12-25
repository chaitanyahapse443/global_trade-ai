import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { DataMode } from "@/src/types/platform";

const REFRESH_TOKEN_KEY = "tradesphere_mobile_refresh_token";

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (configured && configured.length > 0) {
    const normalized = configured.replace(/\/+$/, "");
    if (Platform.OS === "android") {
      return normalized.replace(
        /^(https?:\/\/)(127\.0\.0\.1|localhost)(?=[:/]|$)/i,
        "$110.0.2.2",
      );
    }
    return normalized;
  }
  return Platform.OS === "android"
    ? "http://10.0.2.2:3002/api/v1"
    : "http://127.0.0.1:3002/api/v1";
}

export function getApiMode(): DataMode {
  return process.env.EXPO_PUBLIC_API_MODE === "api" ? "api" : "mock";
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;

  constructor(status: number, code: string, message: string, requestId?: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

let inMemoryAccessToken: string | undefined;
let refreshInFlight: Promise<string | undefined> | null = null;
let onTokenRefreshed: ((token: string | undefined) => void) | null = null;

export function setInMemoryAccessToken(token: string | undefined): void {
  inMemoryAccessToken = token;
}

export function registerTokenRefreshListener(
  listener: ((token: string | undefined) => void) | null,
): void {
  onTokenRefreshed = listener;
}

export async function saveSecureRefreshToken(
  refreshToken: string | undefined,
): Promise<void> {
  if (Platform.OS === "web" || !refreshToken) return;
  try {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  } catch {
    // Ignore if keystore unavailable.
  }
}

export async function getSecureRefreshToken(): Promise<string | undefined> {
  if (Platform.OS === "web") return undefined;
  try {
    const val = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    return val ?? undefined;
  } catch {
    return undefined;
  }
}

export async function clearSecureRefreshToken(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    // Ignore.
  }
}

/**
 * Single-flight refresh mutex: passes refreshToken from SecureStore in JSON body
 * on native devices (where HttpOnly browser cookies are unreliable).
 */
export async function refreshAccessTokenSingleFlight(): Promise<
  string | undefined
> {
  if (getApiMode() !== "api") return undefined;
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const storedRefresh = await getSecureRefreshToken();
      if (!storedRefresh && Platform.OS !== "web") {
        return undefined;
      }

      const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: storedRefresh ? JSON.stringify({ refreshToken: storedRefresh }) : undefined,
        credentials: Platform.OS === "web" ? "include" : "omit",
      });

      if (!response.ok) {
        await clearSecureRefreshToken();
        setInMemoryAccessToken(undefined);
        onTokenRefreshed?.(undefined);
        return undefined;
      }

      const parsed = (await response.json()) as {
        data?: { tokens?: { accessToken?: string; refreshToken?: string } };
        tokens?: { accessToken?: string; refreshToken?: string };
      };
      const tokens = parsed.data?.tokens ?? parsed.tokens;
      if (tokens?.refreshToken) {
        await saveSecureRefreshToken(tokens.refreshToken);
      }
      const nextAccess = tokens?.accessToken;
      setInMemoryAccessToken(nextAccess);
      onTokenRefreshed?.(nextAccess);
      return nextAccess;
    } catch {
      return undefined;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH";
    body?: unknown;
    token?: string;
    organizationId?: string;
    signal?: AbortSignal;
    skipAuthRefresh?: boolean;
  } = {},
): Promise<T> {
  const base = getApiBaseUrl();
  let normalized = path.startsWith("/") ? path : `/${path}`;
  if (base.endsWith("/api/v1") && normalized.startsWith("/api/v1/")) {
    normalized = normalized.slice("/api/v1".length);
  }
  const url = `${base}${normalized}`;
  const token = options.token ?? inMemoryAccessToken;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.organizationId) {
    headers["X-Organization-Id"] = options.organizationId;
  }

  let response = await fetch(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
    credentials: Platform.OS === "web" ? "include" : "omit",
  });

  if (
    response.status === 401 &&
    !options.skipAuthRefresh &&
    getApiMode() === "api"
  ) {
    const refreshed = await refreshAccessTokenSingleFlight();
    if (refreshed) {
      headers.Authorization = `Bearer ${refreshed}`;
      response = await fetch(url, {
        method: options.method ?? "GET",
        headers,
        body:
          options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: options.signal,
        credentials: Platform.OS === "web" ? "include" : "omit",
      });
    }
  }

  if (!response.ok) {
    let code = `HTTP_${response.status}`;
    let message = response.statusText || "Request failed";
    let requestId: string | undefined;
    try {
      const errJson = (await response.json()) as {
        error?: { code?: string; message?: string; requestId?: string };
        code?: string;
        message?: string;
      };
      if (errJson.error) {
        code = errJson.error.code ?? code;
        message = errJson.error.message ?? message;
        requestId = errJson.error.requestId;
      } else if (errJson.message) {
        code = errJson.code ?? code;
        message = errJson.message;
      }
    } catch {
      // Keep fallback.
    }
    throw new ApiClientError(response.status, code, message, requestId);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const parsed = (await response.json()) as { success?: boolean; data?: T } | T;
  if (
    parsed &&
    typeof parsed === "object" &&
    "success" in parsed &&
    parsed.success === true &&
    "data" in parsed
  ) {
    return parsed.data as T;
  }
  return parsed as T;
}
