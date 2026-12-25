# NBK GlobalTrade.ai — Team Integration Guide

**Audience:** Members 1, 2, 3, and 4  
**Phase:** Phase 1 Foundation Complete (no real secrets included in this document)

---

## 1. Verified Prerequisites & Software Versions

| Tool | Required | Verified Local Version (Phase 1 Machine) |
| --- | --- | --- |
| OS | Windows 10/11 (WSL 2), macOS, or Linux | Windows NT 10.0.26300.0 (AMD64) |
| Git | >= 2.40 | `2.47.1.windows.2` |
| Node.js | 22 LTS (`>=22 <25`) | `v22.19.0` |
| npm | >= 10 | `10.9.3` |
| WSL 2 | Version 2 enabled (Windows) | Installed (`Ubuntu-24.04`, v2) |
| Docker Desktop | Engine running | `29.10.2` (build `57d3ebd`) |
| Docker Compose | v2+ | `v5.8.1` |

> **Windows PATH note:** `C:\Users\<user>\AppData\Local\Programs\DockerDesktop\resources\bin` is already in persistent User `PATH` on the Phase 1 setup machine and resolves `docker` in fresh PowerShell sessions. If an already-open terminal reports `docker` missing, open a new terminal or prefix `$env:PATH`. Remove any stale `C:\Program Files\Docker\Docker\resources\bin` entry only if desired. Do **not** install PostgreSQL directly on Windows.

> **Security baseline note:** Core API runtime dependencies were upgraded to **NestJS `12.7.6`**, **Express `5.3.0`**, **Swagger `12.2.0`**, and **Zod `4.6.7`** (0 runtime HTTP advisories). Two CLI-only high advisories remain under `@prisma/config@6.19.3` — see [`docs/architecture/PHASE1_SECURITY_AUDIT.md`](docs/architecture/PHASE1_SECURITY_AUDIT.md).

---

## 2. Repository Setup & Commands

```powershell
# 1. Environment file (NEVER commit .env)
Copy-Item .env.example .env

# 2. Locked dependency install
npm ci

# 3. Validate & start local infrastructure (localhost-only port bindings)
docker compose config --quiet
docker compose up -d
docker compose ps

# 4. Prisma client, migrations & deterministic seed
npm run prisma:generate
npm run prisma:migrate:deploy
npm run db:seed

# 5. Build, verify & start API
npm run build
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run start:api
```

### Health Check & Local Tool URLs

| Service | URL |
| --- | --- |
| API Base URL | `http://127.0.0.1:3000/api/v1` |
| Liveness Probe | `http://127.0.0.1:3000/api/v1/health/live` |
| Readiness Probe (DB + pgvector) | `http://127.0.0.1:3000/api/v1/health/ready` |
| Swagger UI | `http://127.0.0.1:3000/api/docs` |
| OpenAPI JSON | `http://127.0.0.1:3000/api/docs-json` |
| SeaweedFS S3 Endpoint | `http://127.0.0.1:9000` (path-style) |
| SeaweedFS Filer UI | `http://127.0.0.1:9001` |
| Mailpit SMTP | `127.0.0.1:1025` |
| Mailpit Web UI | `http://127.0.0.1:8025` |

---

## 3. Environment Variable Notes

- Copy `.env.example` → `.env` for local development.
- `DATABASE_URL`: Runtime connection string. Compatible with pooled managed PostgreSQL (e.g., Supabase transaction pooler with `?pgbouncer=true&connection_limit=10`).
- `DIRECT_URL`: Direct session connection string used by Prisma migrations.
- `SEED_DEMO_DATA`: Controls fictional demo fixtures in non-production environments. The seed script **always skips demo records when `NODE_ENV=production`**.
- **Never** commit `.env`, API keys, JWT secrets, real government IDs, or real bank details.

---

## 4. Folder Ownership & Migration Rules

| Directory | Owner | Rules |
| --- | --- | --- |
| `apps/api/src/core/`, `common/`, `integrations/` | Member 1 | Core platform, auth, orgs, catalog, infra |
| `apps/api/src/trade/` | Member 3 | RFQs, quotes, orders, docs, compliance, logistics, payments |
| `services/intelligence/` | Member 2 | Agentic AI, HS finder, market intel, risk, negotiation |
| `apps/web/`, `apps/mobile/` | Member 4 | Web and mobile UI/UX |
| `packages/contracts/` | Shared (M1 steward) | Versioned API contracts, permissions, fixtures |
| `prisma/schema.prisma`, `prisma/migrations/` | **Member 1 coordinates** | All schema changes require PR review & proposal template |

### Database Migration Ownership

- Prisma migrations in `prisma/migrations/` are the **single source of truth**.
- **Do not** run `prisma db push --force-reset` or `prisma migrate reset` against shared or production databases.
- Member 2 and Member 3 propose schema additions via [`docs/database/SCHEMA_PROPOSAL_TEMPLATE.md`](docs/database/SCHEMA_PROPOSAL_TEMPLATE.md).

---

## 5. Git Branching & Pull Request Workflow

- **Repository URL:** `https://github.com/chaitanyahapse443/global_trade-ai.git`
- **Protected branches:** `main` (stable releases), `develop` (integration).
- **Primary member development branches:**
  - `feature/member-1-core-backend` (Member 1)
  - `feature/member-2-ai` (Member 2)
  - `feature/member-3-trade` (Member 3)
  - `feature/member-4-frontend` (Member 4)
- **Additional task branch naming:** `fix/<member>-<short-topic>`, `docs/<topic>`, `chore/<topic>`
- **PR rules:**
  1. Touch only your owned directories unless coordinated.
  2. GitHub Actions CI (`ci.yml`) must pass (no tracked `.env`, lint, typecheck, Prisma validate, migrate, idempotent seed, build, unit & e2e tests).
  3. At least 1 peer approval; Member 1 approval required for `prisma/` or `packages/contracts/` changes.
  4. Squash-merge to `develop` (no force-push to `main` or `develop`).

### Implemented vs. Proposed API Endpoints

| Status | Endpoint | Owner | Notes |
| --- | --- | --- | --- |
| **IMPLEMENTED (Phase 1)** | `GET /api/v1/health/live`, `GET /api/v1/health/ready` | Member 1 | Public health & `pgvector` probes |
| **IMPLEMENTED (Phase 2)** | `POST /api/v1/auth/{register,verify-email,resend-verification,login,refresh,logout,logout-all,forgot-password,reset-password,change-password}`, `GET /api/v1/auth/me` | Member 1 | Argon2id + JWT + rotating opaque refresh tokens w/ reuse detection + Mailpit SMTP |
| **IMPLEMENTED (Phase 2)** | `GET/PATCH /api/v1/users/me`, `PATCH /api/v1/admin/users/:userId/status` | Member 1 | Profile & platform-admin suspension |
| **IMPLEMENTED (Phase 2)** | `POST/GET /api/v1/organizations`, `GET/PATCH /api/v1/organizations/:id`, `addresses`, `identifiers`, `trade-profile`, `trade-countries`, `categories`, `factories`, `members`, `invitations` | Member 1 | Transactional owner setup, final-owner guard, format-only ID checks |
| **IMPLEMENTED (Phase 2)** | `/api/v1/organizations/:id/verifications/*`, `bank-references`, `/api/v1/admin/verifications/*` | Member 1 | Controlled transitions, self-approval blocked |
| **IMPLEMENTED (Phase 2)** | `GET /api/v1/categories`, `GET /api/v1/products(/:id)`, `/api/v1/organizations/:id/products/*` | Member 1 | Public `PUBLISHED` discovery, pricing overlap checks, HS candidate review |
| **PROPOSED (Phase 3)** | `/api/v1/files/presign-upload`, `/api/v1/notifications`, `/api/v1/organizations/:id/audit-logs` | Member 1 | Ports defined in `apps/api/src/integrations/` |
| **PROPOSED (Member 2)** | `/api/v1/internal/ai/*` | Member 1 / Member 2 | Scoped HMAC service-to-service proposal |
| **PROPOSED (Member 3)** | `/api/v1/trade/*` | Member 3 | Trade domain placeholder contracts |

> **Development-only demo accounts note:** Seeded demo users in `prisma/seed/seed.ts` carry a non-usable password marker (`!DEMO_ACCOUNT_LOGIN_DISABLED_UNTIL_PHASE_2!`) and are **never** seeded when `NODE_ENV=production`. For local end-to-end testing, register a fresh user via `POST /api/v1/auth/register` and read the verification token in Mailpit (`http://127.0.0.1:8025`).

---

## 6. Shared Fixture UUIDs (Fictional Demo Data)

Canonical constants exported from `packages/contracts/src/fixtures.ts` (`DEMO_FIXTURE_IDS`):

- **Buyer Org:** `DEMO Northstar Retail Imports LLC` → `20000000-0000-4000-8000-000000000001`
- **Supplier Org 1:** `DEMO Kaveri Textiles Pvt Ltd` → `20000000-0000-4000-8000-000000000002`
- **Supplier Org 2:** `DEMO Helios Precision Components GmbH` → `20000000-0000-4000-8000-000000000003`
- **Buyer Owner User:** `10000000-0000-4000-8000-000000000010`
- **Supplier 1 Owner User:** `10000000-0000-4000-8000-000000000020`
- **Supplier 2 Owner User:** `10000000-0000-4000-8000-000000000030`
- **Published Products:**
  - `DEMO Organic Cotton Twill Fabric (280 GSM)` → `50000000-0000-4000-8000-000000000001`
  - `DEMO Stainless Steel 316L Flanged Ball Valve (DN50)` → `50000000-0000-4000-8000-000000000003`
- **Draft Products:** `50000000-0000-4000-8000-000000000002`, `50000000-0000-4000-8000-000000000004`

---

## 7. Member-Specific Integration Handoffs

### For Member 2 (AI & Intelligence Service)
- **Entity contracts:** `prisma/schema.prisma` (`Product`, `ProductHsCodeCandidate`, `ProductCategory`, `Organization`, `OrganizationTradeProfile`).
- **`pgvector` status:** Enabled via versioned Prisma migration (`CREATE EXTENSION IF NOT EXISTS vector;`). **Version difference across environments:**
  - Local Docker (`pgvector/pgvector:pg17`): **`pgvector 1.0.0`**
  - Shared Supabase staging (`pkjoislvtjnunjnkfvwl`): **`pgvector 0.8.2`**
  - **No `vector(N)` columns exist yet** — design for **`pgvector >= 0.8.2` compatibility** and send your chosen embedding model and dimension `N` using `docs/database/SCHEMA_PROPOSAL_TEMPLATE.md`.
- **Shared dev DB security:** Supabase Data API (`anon`/`authenticated`) is locked down (`0` public grants); the API connects via restricted role `nbk_app_runtime` with strict TLS CA verification (`infra/postgres/certs/prod-ca-2021.crt`). PostgreSQL RLS is planned for Phase 3.
- **Integration boundary:** Read [`docs/architecture/AI_INTEGRATION_BOUNDARY.md`](docs/architecture/AI_INTEGRATION_BOUNDARY.md) and `packages/contracts/src/ai-integration.ts`.
- **Hard security rule:** `services/intelligence` must **not** hold unrestricted DB credentials or execute raw SQL. All AI outputs enter as `source = 'AI_SUGGESTED'` with `modelVersion` and `confidence` for human review.

### For Member 3 (Trade Domain Backend)
- **Core identifiers:** Reference `organizations.id` (UUID), `users.id` (UUID), `products.id` (UUID), `file_assets.id` (UUID), `countries.code` (CHAR(2)), `currencies.code` (CHAR(3)), and `units_of_measure.code`.
- **Permission conventions:** Use `<module>:<action>` codes defined in `packages/contracts/src/permissions.ts` (`trade:rfq_create`, `trade:rfq_read`, `trade:quote_submit`, `trade:order_read`, `trade:order_manage`, `trade:document_manage`, `trade:shipment_track`).
- **Workspace location:** Place modules strictly under `apps/api/src/trade/` and wire into `TradeBoundaryModule`.
- **Schema changes:** Submit `docs/database/SCHEMA_PROPOSAL_TEMPLATE.md` before modifying `prisma/schema.prisma`.

### For Member 4 (Web & Mobile Frontend)
- **API Base URL:** `http://127.0.0.1:3000/api/v1` (OpenAPI JSON at `http://127.0.0.1:3000/api/docs-json`).
- **Endpoint contracts:** See `packages/contracts/src/endpoints.ts` (`IMPLEMENTED` vs `PROPOSED`).
- **Sample JSON fixtures:**
  - `packages/contracts/fixtures/auth-me.sample.json`
  - `packages/contracts/fixtures/organization.sample.json`
  - `packages/contracts/fixtures/products.list.sample.json`
  - `packages/contracts/fixtures/error.sample.json`
- **Auth, CSRF & Refresh Retry Rules:**
  - Access tokens are short-lived (`900s`) — keep in memory (avoid `localStorage` for web).
  - **Web clients:** send `credentials: 'include'` so the `HttpOnly; SameSite=Lax; Path=/api/v1/auth` refresh cookie is transmitted. Cookie-based `POST /api/v1/auth/refresh` **requires** a trusted `Origin` (or `Referer`) matching `CORS_ALLOWED_ORIGINS` / `APP_PUBLIC_WEB_URL` and rejects `Sec-Fetch-Site: cross-site` (`403`).
  - **Mobile clients:** pass `{ "refreshToken": "..." }` in the JSON body and store tokens in OS Keychain/Keystore.
  - **CRITICAL — Single-flight refresh:** Refresh token rotation enforces **reuse detection**. Simultaneous `POST /api/v1/auth/refresh` calls carrying the same token will revoke the entire session family (`401`). Clients **must** serialize/deduplicate concurrent refresh calls through a single shared in-flight promise/mutex, and redirect to login on `401`.
- **AI provenance restriction:** Ordinary organization users calling `POST /api/v1/organizations/:id/products/:productId/hs-candidates` cannot submit `source: "AI_SUGGESTED"`, `modelVersion`, or `confidence` (`400`).
- **CORS:** Default allowed origins in `.env.example`: `http://localhost:3001`, `http://localhost:5173`, `http://127.0.0.1:3001`.
