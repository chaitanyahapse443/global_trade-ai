# AI Integration Boundary (`services/intelligence` ↔ `apps/api`)

- **Core API Owner:** Member 1
- **AI Service Owner:** Member 2
- **Phase 1 Status:** Proposed contract only (no AI endpoints or service code implemented yet).

## Non-Negotiable Security Rules

1. **No direct database access:** `services/intelligence` MUST NOT receive PostgreSQL admin credentials, `DATABASE_URL`, or execute arbitrary SQL.
2. **Scoped service-to-service authentication:** Proposed signed request headers (`packages/contracts/src/ai-integration.ts`):
   - `X-Service-Client-Id`: registered client identifier
   - `X-Service-Timestamp`: Unix epoch seconds (reject skew > 300s)
   - `X-Service-Nonce`: unique UUIDv4 per request (replay protection)
   - `X-Service-Signature`: `HMAC-SHA256(secret, method + "\n" + path + "\n" + timestamp + "\n" + nonce + "\n" + sha256(body))`
   - `X-Organization-Id`: explicit tenant scope being processed
   - `X-Request-Id`: distributed correlation ID
3. **Human-in-the-loop provenance:**
   - AI-generated HS code suggestions are written to `product_hs_code_candidates` with `source = 'AI_SUGGESTED'`, `model_version`, `confidence`, and `review_status = 'PENDING'`.
   - They do **not** overwrite a verified product HS code without human review.
4. **Vector embedding coordination:**
   - The `pgvector` extension is enabled via Prisma migration.
   - Coordinate the exact embedding model and dimension `N` with Member 1 before introducing any `vector(N)` column or HNSW/IVFFlat index.
