# NBK GlobalTrade.ai

Multi-tenant, agentic AI-powered international B2B import-export SaaS platform.

> **Current Stage:** Phase 2 — Core Backend Implemented (Member 1 scope: auth, RBAC, users, organizations, business verification, product catalog, Mailpit email adapter, audit persistence).  
> Trade modules (Member 3), AI services (Member 2), full S3 presigned upload/download API (Phase 3), and web/mobile UI (Member 4) are **not** implemented yet.
>
> **Verified Core Stack:** NestJS `12.7.6` (Express `5.3.0`), Swagger `12.2.0`, Zod `4.6.7`, Prisma `6.19.3`, PostgreSQL `17.12` + `pgvector 1.0.0`, SeaweedFS `3.85` (S3-compatible), Mailpit `v1.21.8`. See [`docs/architecture/PHASE1_SECURITY_AUDIT.md`](docs/architecture/PHASE1_SECURITY_AUDIT.md) for the dependency audit & remediation report.

## Repository Structure

```text
NBK-GlobalTrade-AI/
├── apps/
│   ├── api/                 # Modular NestJS Core API (M1 core/common/integrations, M3 trade)
│   ├── web/                 # Web app placeholder (Member 4)
│   └── mobile/              # Mobile app placeholder (Member 4)
├── services/
│   └── intelligence/        # AI service placeholder (Member 2)
├── packages/
│   └── contracts/           # Shared v1 API contracts, permissions, UUID fixtures & JSON samples
├── prisma/
│   ├── schema.prisma        # Core normalized PostgreSQL schema (37 models)
│   ├── migrations/          # Versioned SQL migrations incl. pgvector & CHECK constraints
│   └── seed/                # Deterministic, idempotent dev seed (blocked in production)
├── infra/docker/            # Explicit dev database initialization SQL
├── docs/                    # ADRs, architecture, database guide, API conventions
├── tests/                   # Cross-package integration test home
├── scripts/                 # Environment & database check scripts
├── .github/workflows/       # GitHub Actions CI pipeline
├── docker-compose.yml       # Local PostgreSQL 17 + pgvector, SeaweedFS S3, Mailpit
├── .env.example             # Safe placeholder env configuration
└── TEAM_INTEGRATION_GUIDE.md
```

## Quick Start (Local Development)

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Install pinned dependencies:
   ```powershell
   npm ci
   ```
3. Start local Docker services (PostgreSQL + pgvector, S3 storage, Mailpit):
   ```powershell
   docker compose up -d
   docker compose ps
   ```
4. Generate Prisma client, apply migrations, and run the repeatable seed:
   ```powershell
   npm run prisma:generate
   npm run prisma:migrate:deploy
   npm run db:seed
   ```
5. Build and run the API:
   ```powershell
   npm run build
   npm run start:api
   ```
6. Verify endpoints:
   - Liveness: `http://127.0.0.1:3000/api/v1/health/live`
   - Readiness: `http://127.0.0.1:3000/api/v1/health/ready`
   - Swagger UI: `http://127.0.0.1:3000/api/docs`
   - Mailpit UI: `http://127.0.0.1:8025`
   - S3 Filer UI: `http://127.0.0.1:9001`

See [`TEAM_INTEGRATION_GUIDE.md`](TEAM_INTEGRATION_GUIDE.md) for full onboarding, ownership boundaries, Git workflow, and member-specific integration instructions.
