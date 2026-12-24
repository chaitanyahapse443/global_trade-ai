# `services/intelligence` — Owner: Member 2

This directory is reserved for the **separately deployable NBK GlobalTrade.ai Intelligence Service**:

- Agentic AI workflows & AI trade advisor
- AI RFQ engine & HS code finder
- Market intelligence & recommendations
- Risk assessment
- AI negotiation assistance
- Embedding generation (coordinate vector dimensions with Member 1 before adding `vector(N)` columns)

## Phase 1 Status

Placeholder boundary only — **no AI service implementation is added in Phase 1**.

## Security & Integration Boundary

- This service **MUST NOT** receive unrestricted PostgreSQL admin credentials or execute arbitrary SQL.
- All reads/writes to core platform entities go through scoped service-to-service APIs on `apps/api` (see [`../../docs/architecture/AI_INTEGRATION_BOUNDARY.md`](../../docs/architecture/AI_INTEGRATION_BOUNDARY.md)).
- AI-generated product descriptions and HS code candidates carry provenance metadata (`source`, `modelVersion`, `confidence`) and require human review before becoming authoritative.
- Propose any dedicated schema changes via [`../../docs/database/SCHEMA_PROPOSAL_TEMPLATE.md`](../../docs/database/SCHEMA_PROPOSAL_TEMPLATE.md).
