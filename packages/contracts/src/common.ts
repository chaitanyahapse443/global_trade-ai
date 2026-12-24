/**
 * Common envelope, pagination, error, identifier, and formatting types.
 */

export const API_VERSION_PREFIX = '/api/v1' as const;
export const REQUEST_ID_HEADER = 'x-request-id' as const;
export const IDEMPOTENCY_KEY_HEADER = 'idempotency-key' as const;
export const ORGANIZATION_CONTEXT_HEADER = 'x-organization-id' as const;

export type Uuid = string;
export type IsoTimestampUtc = string; // RFC 3339 / ISO-8601 UTC e.g. "2026-12-24T10:00:00.000Z"
export type IsoCountryCode = string; // ISO 3166-1 alpha-2 e.g. "IN", "US", "DE"
export type IsoCurrencyCode = string; // ISO 4217 e.g. "USD", "EUR", "INR"
export type DecimalString = string; // Exact decimal serialized as string e.g. "1250.5000"

export interface ApiMeta {
  requestId: string;
  timestamp: IsoTimestampUtc;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorDetail {
  field?: string;
  issue: string;
  code?: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
  requestId: string;
  timestamp: IsoTimestampUtc;
  path: string;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorBody;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface HealthLiveResponse {
  status: 'ok';
  service: string;
  version: string;
  uptimeSeconds: number;
  timestamp: IsoTimestampUtc;
}

export interface HealthReadyCheck {
  status: 'up' | 'down';
  latencyMs?: number;
  details?: string;
}

export interface HealthReadyResponse {
  status: 'ready' | 'not_ready';
  service: string;
  version: string;
  timestamp: IsoTimestampUtc;
  checks: {
    database: HealthReadyCheck;
    pgvector: HealthReadyCheck;
  };
}
