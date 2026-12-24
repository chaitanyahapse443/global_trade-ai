# Database Engineering & Production Hardening Guide

## Environment Separation

| Environment | Connection Config | Migrations | Seed Policy |
| --- | --- | --- | --- |
| Local dev | Docker Compose `pgvector/pgvector:pg17` on `127.0.0.1:5432` | `prisma migrate dev` / `deploy` | Demo fixtures allowed (`SEED_DEMO_DATA=true`) |
| Shared integration (e.g., Supabase) | `DATABASE_URL` (pooled) + `DIRECT_URL` (direct) | `prisma migrate deploy` ONLY | Reference data + roles only; no destructive resets |
| Production | Managed PostgreSQL with TLS (`?sslmode=verify-full`) | CI/CD `prisma migrate deploy` with dedicated migration role | **BLOCKED** for demo users/orgs (`NODE_ENV=production`) |

## Model Inventory (Phase 2 — 38 Domain Models + `_prisma_migrations`)

- **Shared Reference (3):** `Country`, `Currency`, `UnitOfMeasure`
- **Identity & Access (12):** `User`, `UserProfile`, `Role`, `Permission`, `RolePermission`, `PlatformRoleAssignment` *(added in Migration 3)*, `OrganizationMembership`, `MembershipRole`, `OrganizationInvitation`, `RefreshToken`, `EmailVerificationToken`, `PasswordResetToken`
- **Business Registration (11):** `Organization`, `OrganizationAddress`, `OrganizationIdentifier`, `OrganizationTradeProfile`, `OrganizationTradeCountry`, `OrganizationCategory`, `Factory`, `BusinessVerification`, `VerificationDocument`, `VerificationReview`, `BankVerificationReference`
- **Product Catalog (8):** `ProductCategory`, `Product`, `ProductHsCodeCandidate`, `ProductSpecification`, `ProductMedia`, `ProductCertificate`, `ProductPackaging`, `ProductPricingTier`
- **Shared Platform Services (4):** `FileAsset`, `Notification`, `AuditLog`, `IdempotencyRecord`

*(Total: 37 models including `ProductHsCodeCandidate` for explicit HS code provenance and review.)*

## Production Readiness Checklist (NOT Completed in Phase 1)

- [ ] TLS enforced (`sslmode=verify-full`) on both `DATABASE_URL` and `DIRECT_URL`.
- [ ] Separate restricted runtime DB role (no DDL, no superuser, no `UPDATE`/`DELETE` on `audit_logs`).
- [ ] Separate migration DB role used only in CI/CD deployment jobs.
- [ ] Connection pooler sized for API replicas (PgBouncer / RDS Proxy / Supabase pooler).
- [ ] Secrets stored in cloud Secret Manager / Vault (never `.env` files in repo).
- [ ] Automated daily encrypted backups + Point-in-Time Recovery (PITR) tested by restore drill.
- [ ] Slow query logging, connection utilization, and replication lag monitoring configured.
