import {
  AiDescriptionSuggestionPayload,
  AiHsCodeSuggestionPayload,
} from '@nbk/contracts';

/**
 * Authorized AI enrichment boundary interface (Member 2 owns AI algorithms).
 *
 * Security invariants:
 * - Member 2 services NEVER receive raw PostgreSQL credentials or SQL access.
 * - AI outputs ALWAYS carry provenance (source = AI_SUGGESTED, modelVersion,
 *   confidence) and enter human review workflows.
 * - AI-generated HS codes are NEVER treated as officially verified customs classifications.
 */
export interface AiVerificationAssessmentEvidence {
  organizationId: string;
  verificationId: string;
  modelVersion: string;
  riskSignal: 'LOW' | 'MEDIUM' | 'HIGH';
  confidence: number;
  summary: string;
  evidenceRefs: string[];
  generatedAt: string;
}

export const AI_ENRICHMENT_BOUNDARY_PORT = Symbol('AI_ENRICHMENT_BOUNDARY_PORT');

export interface AiEnrichmentBoundaryPort {
  recordHsCodeCandidate(payload: AiHsCodeSuggestionPayload): Promise<{ candidateId: string }>;
  recordDescriptionSuggestion(payload: AiDescriptionSuggestionPayload): Promise<void>;
  recordVerificationEvidence(evidence: AiVerificationAssessmentEvidence): Promise<void>;
}
