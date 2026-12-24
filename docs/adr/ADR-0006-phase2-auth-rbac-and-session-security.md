# ADR-0006: Authentication, Session Security, RBAC & Multi-Tenant Isolation (Phase 2)

- **Status:** Accepted
- **Date:** 2026-12-24
- **Owner:** Member 1

## Decisions

1. **Password hashing:** Argon2id (`argon2@0.45.3`), configurable `ARGON2_MEMORY_COST_KIB` (default `65536`), `ARGON2_TIME_COST` (default `3`), `ARGON2_PARALLELISM` (default `1`). No plaintext or weak hash storage.
2. **Access tokens:** Short-lived JWT (`JWT_ACCESS_TTL_SECONDS=900`), validated for signature, `iss`, `aud`, `exp`, and `typ: 'access'`, PLUS active DB session check on every private request (immediate suspension/revocation takes effect without waiting for TTL expiry).
3. **Refresh tokens:** Cryptographically random opaque tokens (48 bytes base64url), stored strictly as SHA-256 hashes in `refresh_tokens`. Atomic rotation on every `/auth/refresh`; presenting a revoked token triggers **reuse detection** and revokes the entire `sessionId` family in a transaction.
4. **Web & mobile token transport:**
   - **Web:** `HttpOnly; SameSite=Lax; Secure (staging/prod)` cookie scoped to `/api/v1/auth` alongside short-lived Bearer access token in memory.
   - **Mobile:** Bearer access token + `refreshToken` in JSON body stored in OS Keychain / Keystore.
   - **CSRF considerations:** Refresh cookie uses `SameSite=Lax` and `Path=/api/v1/auth`. Cookie-based `POST /api/v1/auth/refresh` additionally rejects `Sec-Fetch-Site: cross-site` and requires `Origin` (or `Referer` origin) to match configured trusted origins (`403`). API routes authenticate via `Authorization: Bearer` header (immune to ambient cookie CSRF).
   - **SMTP failure resilience:** Resend-verification and password-reset create the new token *before* calling SMTP, delete the unsent token on failure, and only invalidate prior usable tokens *after* SMTP delivery succeeds.
   - **Final-owner concurrency:** Organization owner role updates and member removals acquire a row-level `SELECT ... FROM organizations WHERE id = $1 FOR UPDATE` lock inside the transaction before counting remaining `ORG_OWNER` members.
   - **AI provenance restriction:** Ordinary organization HS-code candidate endpoints force `source = HUMAN` and reject `AI_SUGGESTED`, `modelVersion`, and `confidence` fields (`400`).
5. **Single-use recovery tokens:** Email verification, password reset, and organization invitation tokens are SHA-256 hashed, time-limited, and claimed atomically via `updateMany({ where: { id, consumedAt: null } })`. Registration, resend-verification, and forgot-password return generic responses to prevent user enumeration.
6. **Deny-by-default authorization:** Global `JwtAuthGuard` + `ThrottlerGuard` via `APP_GUARD`. Endpoints must opt in to public access via `@Public()`. `OrgMembershipGuard` treats `X-Organization-Id` as untrusted selection input and rejects mismatches against `:organizationId`.
7. **Platform RBAC:** Explicit `platform_role_assignments` table (Migration 3) keeps `PLATFORM_ADMIN` / `PLATFORM_VERIFIER` / `PLATFORM_SUPPORT` strictly separated from tenant `OrganizationMembership` roles.
8. **PostgreSQL RLS roadmap:** Application-level tenant isolation is enforced and negative-tested in Phase 2. Phase 3 requirements (restricted non-bypass role, `SET LOCAL`, pooled-connection tests) are documented in [`docs/database/POSTGRESQL_RLS_PHASE3.md`](../database/POSTGRESQL_RLS_PHASE3.md).
