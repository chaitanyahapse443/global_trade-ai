/**
 * Scoped Service-to-Service Integration Contract for Member 2 (AI Service).
 *
 * Security invariants:
 * 1. services/intelligence NEVER receives direct database admin credentials.
 * 2. services/intelligence NEVER executes arbitrary SQL.
 * 3. Every callback into apps/api carries a signed service assertion containing:
 *    - clientId, keyId, timestamp, nonce, requestId, organizationId, scopes[]
 * 4. AI outputs written back to core entities are ALWAYS tagged with provenance
 *    (source: 'AI_SUGGESTED', modelVersion, confidence) and enter review workflows.
 */

export const AI_SERVICE_HEADERS = {
  CLIENT_ID: 'x-service-client-id',
  TIMESTAMP: 'x-service-timestamp',
  SIGNATURE: 'x-service-signature', // HMAC-SHA256(method + path + timestamp + nonce + sha256(body))
  NONCE: 'x-service-nonce',
  ORGANIZATION_ID: 'x-organization-id',
  REQUEST_ID: 'x-request-id',
} as const;

export type AiServiceScope =
  | 'ai:product:read'
  | 'ai:product:propose_hs'
  | 'ai:product:propose_description'
  | 'ai:market_insights:read';

export interface AiHsCodeSuggestionPayload {
  organizationId: string;
  productId: string;
  hsCode: string;
  description: string;
  modelVersion: string;
  sourceReference?: string;
  confidence: number; // 0.0 - 1.0
  reasoningSummary?: string;
}

export interface AiDescriptionSuggestionPayload {
  organizationId: string;
  productId: string;
  internationalDescription: string;
  keywords: string[];
  modelVersion: string;
  confidence: number; // 0.0 - 1.0
}
