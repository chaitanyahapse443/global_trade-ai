# ADR-0004: Hybrid Database Strategy and Tenant Isolation

- **Status:** Accepted
- **Date:** 2026-12-24
- **Owner:** Member 1

## Context

Four developers need isolated local databases that never conflict, plus a safe path to a shared integration database (e.g., Supabase) and hardened production PostgreSQL.

## Decision

1. **Local dev:** Each member runs an independent Docker Compose PostgreSQL 17 + pgvector database bound strictly to `127.0.0.1` with a persistent named volume (`nbk_postgres_data`).
2. **Shared integration (future):** Configuration supports separate `DATABASE_URL` (transaction pooler, e.g., PgBouncer/Supabase) and `DIRECT_URL` (direct session for Prisma migrations). Destructive commands (`migrate reset`, `db push --force-reset`) are **forbidden** on shared/production databases.
3. **Production conventions:** Require TLS (`?sslmode=verify-full`), least-privilege runtime DB role (separate from migration role), connection pooling, secret manager injection, automated encrypted backups with PITR, and query/latency monitoring.
4. **Tenant isolation:** Every private org-owned table carries `organization_id` and tenant-aware composite indexes. Phase 2 enforces application-layer tenant guards + service-layer scoping, paired with optional PostgreSQL Row-Level Security (RLS) policies on sensitive tables. **Tenant isolation MUST NOT be declared complete until negative cross-tenant access tests pass.**

## Consequences

- **Positive:** Safe parallel development and smooth transition to managed PostgreSQL without schema rework.
- **Negative:** Requires disciplined negative authorization testing in Phase 2.
