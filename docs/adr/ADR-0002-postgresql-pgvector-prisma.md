# ADR-0002: PostgreSQL 17, pgvector, and Prisma ORM

- **Status:** Accepted
- **Date:** 2026-12-24
- **Owner:** Member 1

## Context

Core platform data (identity, RBAC, organizations, business verification, product catalogs, pricing tiers, audit logs, and future trade transactions) is highly relational, multi-tenant, and financial/compliance sensitive. Semantic search and AI embeddings will also be needed in later phases.

## Decision

1. Use **PostgreSQL 17** running via Docker (`pgvector/pgvector:pg17`) in local development — never installed directly on Windows host machines.
2. Enable the **`pgvector` extension** through a versioned Prisma migration so every environment (local, shared staging, production) matches.
3. Do **not** declare `vector(N)` columns until Member 2 confirms the final embedding model and vector dimension.
4. Use **Prisma ORM 6.19.3** with versioned SQL migrations (`prisma/migrations/`) as the authoritative schema history, configured with both `DATABASE_URL` (pooled runtime) and `DIRECT_URL` (migrations) for Supabase/PgBouncer compatibility. Note: `prisma@6.19.3` carries two CLI-only high advisories via `@prisma/config` (`deepmerge-ts`, `effect`) tracked in `docs/architecture/PHASE1_SECURITY_AUDIT.md`; migrating to Prisma 7/8 (driver adapter + `prisma.config.ts`) is planned as a dedicated RFC/PR.

## Consequences

- **Positive:** Strong referential integrity, exact `Decimal` types for currency/quantities, UTC `timestamptz(3)`, native JSONB for flexible audit/checklist snapshots, vector readiness without adding a separate vector database in Phase 1.
- **Negative:** Prisma does not natively express PostgreSQL `CHECK` constraints or RLS policies in `schema.prisma`, so those are maintained cleanly in versioned SQL migration files.
