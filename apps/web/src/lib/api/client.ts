import type { ApiErrorPayload, DataMode } from "@/lib/types/platform";

const DEFAULT_API_BASE_URL = "http://127.0.0.1:3000/api/v1";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  return configured && configured.length > 0
    ? configured.replace(/\/+$/, "")
    : DEFAULT_API_BASE_URL;
}

export function getApiMode(): DataMode {
  return process.env.NEXT_PUBLIC_API_MODE === "api" ? "api" : "mock";
}

interface BackendSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: { requestId?: string; timestamp?: string };
}

interface BackendErrorEnvelope {
  success: false;
  error: {
    code?: string;
    message?: string;
    details?: { field?: string; issue?: string }[];
    requestId?: string;
  };
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = payload.code;
    this.requestId = payload.request_id;
    this.fieldErrors = payload.field_errors;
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

/**
 * Single-flight refresh mutex: prevents concurrent POST /auth/refresh calls
 * that would trigger Member 1's refresh-token reuse detection.
 */
export async function refreshAccessTokenSingleFlight(): Promise<
  string | undefined
> {
  if (getApiMode() !== "api") return undefined;
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        headers: { Accept: "application/json" },
        credentials: "include",
      });
      if (!response.ok) {
        setInMemoryAccessToken(undefined);
        onTokenRefreshed?.(undefined);
        return undefined;
      }
      const parsed = (await response.json()) as
        | BackendSuccessEnvelope<{ tokens?: { accessToken?: string } }>
        | { tokens?: { accessToken?: string } };
      const data =
        "success" in parsed && parsed.success
          ? parsed.data
          : (parsed as { tokens?: { accessToken?: string } });
      const nextToken = data.tokens?.accessToken;
      setInMemoryAccessToken(nextToken);
      onTokenRefreshed?.(nextToken);
      return nextToken;
    } catch {
      return undefined;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  organizationId?: string;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  skipAuthRefresh?: boolean;
}

function buildUrl(path: string): string {
  const base = getApiBaseUrl();
  let normalized = path.startsWith("/") ? path : `/${path}`;
  if (base.endsWith("/api/v1") && normalized.startsWith("/api/v1/")) {
    normalized = normalized.slice("/api/v1".length);
  }
  return `${base}${normalized}`;
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  let payload: ApiErrorPayload = {
    code: `HTTP_${response.status}`,
    message: response.statusText || "Request failed",
  };

  try {
    const raw = (await response.json()) as
      | Partial<BackendErrorEnvelope>
      | Partial<ApiErrorPayload>;

    if ("error" in raw && raw.error && typeof raw.error.message === "string") {
      const fieldErrors: Record<string, string[]> = {};
      for (const detail of raw.error.details ?? []) {
        if (detail.field && detail.issue) {
          fieldErrors[detail.field] = [
            ...(fieldErrors[detail.field] ?? []),
            detail.issue,
          ];
        }
      }
      payload = {
        code: raw.error.code ?? payload.code,
        message: raw.error.message,
        request_id: raw.error.requestId,
        field_errors:
          Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      };
    } else if ("message" in raw && typeof raw.message === "string") {
      payload = {
        code: typeof raw.code === "string" ? raw.code : payload.code,
        message: raw.message,
        request_id: raw.request_id,
        field_errors: raw.field_errors,
      };
    }
  } catch {
    // Keep fallback payload when response body is not JSON.
  }

  return new ApiClientError(response.status, payload);
}

/**
 * Gateway HTTP client aligned with Member 1's ApiSuccessResponse<T> and
 * ApiErrorResponse envelopes, cookie-based single-flight refresh, and
 * X-Organization-Id tenant context.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const url = buildUrl(path);
  const token = options.token ?? inMemoryAccessToken;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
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
    credentials: "include",
  });

  if (
    response.status === 401 &&
    !options.skipAuthRefresh &&
    getApiMode() === "api"
  ) {
    const refreshedToken = await refreshAccessTokenSingleFlight();
    if (refreshedToken) {
      headers.Authorization = `Bearer ${refreshedToken}`;
      response = await fetch(url, {
        method: options.method ?? "GET",
        headers,
        body:
          options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: options.signal,
        credentials: "include",
      });
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const parsed = (await response.json()) as BackendSuccessEnvelope<T> | T;
  if (
    parsed &&
    typeof parsed === "object" &&
    "success" in parsed &&
    (parsed as BackendSuccessEnvelope<T>).success === true &&
    "data" in parsed
  ) {
    return (parsed as BackendSuccessEnvelope<T>).data;
  }

  return parsed as T;
}
