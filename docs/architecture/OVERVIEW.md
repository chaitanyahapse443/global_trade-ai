# Architecture & Directory Ownership

## System Context (Phase 1)

```mermaid
flowchart LR
  Web["apps/web (Member 4)"] --> API["apps/api - NestJS (Members 1 & 3)"]
  Mobile["apps/mobile (Member 4)"] --> API
  API --> PG["PostgreSQL 17 + pgvector"]
  API --> S3["S3-Compatible Storage (SeaweedFS local)"]
  API --> Mail["Mailpit SMTP (local)"]
  AI["services/intelligence (Member 2)"] <-->|"Scoped HMAC Service API"| API
```

## Directory Ownership Matrix

| Path | Owner | Phase 1 Status |
| --- | --- | --- |
| `apps/api/src/core/` | Member 1 | Implemented (config, Prisma, health) |
| `apps/api/src/common/` | Member 1 | Implemented (logging, request ID, error filter) |
| `apps/api/src/integrations/` | Member 1 | Placeholder boundary module |
| `apps/api/src/trade/` | Member 3 | Empty boundary module + README |
| `apps/web/` | Member 4 | Placeholder README only |
| `apps/mobile/` | Member 4 | Placeholder README only |
| `services/intelligence/` | Member 2 | Placeholder README only |
| `packages/contracts/` | Member 1 (shared) | Implemented (types, endpoints, permissions, fixtures) |
| `prisma/schema.prisma`, `prisma/migrations/` | Member 1 (coordinated) | Implemented core schema + migrations |
| `prisma/seed/` | Member 1 | Implemented deterministic idempotent seed |
| `infra/docker/` | Member 1 | Implemented DB init script |
| `docs/` | Member 1 (shared) | Implemented ADRs, architecture, DB, API docs |
| `.github/workflows/` | Member 1 | Implemented CI pipeline |
| `scripts/` | Member 1 | Implemented env & DB helper scripts |

## Tenant Isolation & RLS Strategy

- Every private organization-scoped record includes `organization_id` and tenant-aware composite indexes.
- Application layer (Phase 2):
  1. Authenticate user JWT and resolve active `OrganizationMembership`.
  2. Enforce RBAC permission checks from `packages/contracts/src/permissions.ts`.
  3. Require explicit `organizationId` scoping on every repository query.
- Optional PostgreSQL RLS layer (Phase 2+):
  - Set `app.current_organization_id` via `SET LOCAL` inside request-scoped transactions.
  - Enable RLS policies on private tables using a non-bypass runtime DB role.
- **Verification rule:** Tenant isolation is **NOT** considered complete until automated negative cross-tenant access tests pass (Member A cannot read/update/delete Member B's org resources, files, verifications, drafts, or audit logs).
