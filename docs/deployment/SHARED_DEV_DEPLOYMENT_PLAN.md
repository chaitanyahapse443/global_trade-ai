# Shared Development Backend Deployment Plan (Phase 2)

- **Baseline Commit:** `5234e07809d788ec987fe57d189f3c06417af98b` (`feature/member-1-core-backend`)
- **Purpose:** Give Member 4 a live HTTPS shared development backend to integrate PR #1 (`TradeSphere` web/mobile MVP) without waiting for Phase 3.
- **Status:** **Shared Supabase database (`pkjoislvtjnunjnkfvwl`) migrated, locked down, seeded, and verified via `nbk_app_runtime`. Render web service hosting is NOT deployed yet.**
- **Data policy:** Authorized team members and **synthetic data only** (no real PII, government IDs, bank credentials, or customer documents).

---

## 1. Recommended Architecture (\$0/month Free-Tier Shared Dev)

```mermaid
flowchart LR
  M4["Member 4 Web/Mobile (HTTPS)"] -->|"Prefer same-origin /api rewrite OR Bearer JSON"| API["Render Free Web Service (Docker, NestJS 12)"]
  API -->|"TLS + Supavisor Pooler (:6543, ?pgbouncer=true)"| Supa["Supabase Free PostgreSQL 17 + pgvector"]
  Mig["One-time CI/Manual Migrate"] -->|"TLS Direct (:5432, migrator role)"| Supa
  API -->|"HTTPS :443 (Brevo API v3 — SMTP blocked on Render Free)"| SMTP["Brevo Free HTTPS API (300/day free)"]
```

- **Separate Database Guarantee:** Supabase shared dev database is **completely isolated** from every developer's local Docker Compose `nbk-postgres`.
- **Mailpit Policy:** Mailpit is **never** exposed publicly — local dev uses `EMAIL_PROVIDER=smtp` (Mailpit), while Render Free uses `EMAIL_PROVIDER=brevo` over HTTPS port `443` (**Render Free blocks outbound SMTP ports 25, 465, and 587**).
- **Existing Supabase Project:** `pkjoislvtjnunjnkfvwl` (`https://pkjoislvtjnunjnkfvwl.supabase.co`) — **do NOT create another Supabase project.**
- **Public Registration Guard:** Shared dev sets `AUTH_REGISTRATION_MODE=allowlist` with `AUTH_REGISTRATION_ALLOWED_EMAILS` restricting signups strictly to authorized team members.

---

## 2. Official Free-Tier Provider Comparison (Verified Dec 2026)

| Provider | Free Plan Specs | Sleep / Pause Behavior | Potential Charges / Limits | Verdict |
| --- | --- | --- | --- | --- |
| **Render** (Web Service) | `$0/mo`, 750 free instance hrs/month, ephemeral disk, auto HTTPS | Spins down after **15 min** idle; **~1 min** cold start | Paid Starter starts at `$7/mo` to stop sleep; no surprise overage on free Hobby | **Recommended** (blueprint `render.yaml` ready) |
| **Railway** (Free Plan) | `$0/mo`, `$5/mo` usage grant (1 vCPU, 0.5 GB RAM, 3 services, 100 GB egress) | Sleeps after **5–10 min** without outbound traffic | Stops at `$5` cap until cycle reset or upgrade (`$5/mo` Hobby) | Strong alternative |
| **Koyeb** (Free Instance) | 1 free Web Service: 0.1 vCPU, **512 MB RAM**, 2 GB disk (Frankfurt / Washington D.C. only) | Scales to zero after **1 hr** idle (cannot customize) | No volumes on free | Good backup, lower CPU (0.1 vCPU slows Argon2id) |
| **Supabase** (PostgreSQL) | `$0/mo`, **500 MB DB**, shared Nano (0.5 GB RAM), 2 active projects, native **`pgvector`**, Supavisor pooler | Pauses after **7 days** of inactivity (manual resume up to 1 yr) | Upgrade required if >500 MB or always-on needed | **Recommended DB** |
| **Brevo SMTP** | `$0/mo`, **300 emails/day** (no CC required) | None | Daily cap (extra queued up to 1,000) | **Recommended SMTP** (if no custom domain verified on Resend) |
| **Resend SMTP** | `$0/mo`, **3,000 emails/mo**, **100/day** | None | Hard stop (`429`) at cap; unverified domain only sends to owner email | Great option once a domain is verified |

**Estimated Shared Dev Cost:** **`$0 / month`** (assuming single Render free web service + 1 Supabase free project + Brevo or Resend free SMTP).

---

## 3. Supabase PostgreSQL Compatibility Checklist

- **`pgvector` Version Difference (IMPORTANT for Member 2):**
  - Local Docker (`pgvector/pgvector:pg17`): **`pgvector 1.0.0`**
  - Remote Supabase (`pkjoislvtjnunjnkfvwl`, `eu-central-1`): **`pgvector 0.8.2`**
  - Migration `20261224090100_enable_pgvector_and_check_constraints` executes cleanly on both. Member 2 must target **`pgvector >= 0.8.2` features only** before proposing `vector(N)` columns or indexes.
- **IPv4 vs IPv6 (CRITICAL):** Direct `db.pkjoislvtjnunjnkfvwl.supabase.co:5432` has **no IPv4 `A` record** (IPv6-only). Use the verified Supavisor pooler host `aws-0-eu-central-1.pooler.supabase.com`:
  - `DATABASE_URL` (runtime): IPv4 **Transaction Pooler** (`:6543/postgres?pgbouncer=true&connection_limit=10&sslmode=require&sslaccept=strict&sslcert=/app/infra/postgres/certs/prod-ca-2021.crt`).
  - `DIRECT_URL` (migrations): IPv4 **Session Pooler** (`:5432/postgres?sslmode=require&sslaccept=strict&sslcert=../infra/postgres/certs/prod-ca-2021.crt`).
- **Strict TLS Certificate Verification (Verified):**
  - Official public root CA: [`infra/postgres/certs/prod-ca-2021.crt`](../../infra/postgres/certs/prod-ca-2021.crt) (`CN=Supabase Root 2021 CA`, valid `Apr 28 2021` → `Apr 26 2031`, file SHA-256 `700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7`, cert fingerprint `80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`).
  - Verified `TLSv1.3` / `TLS_AES_256_GCM_SHA384` handshake with `rejectUnauthorized: true` on both `:5432` and `:6543`.
  - Prisma 6.19.3 **negative test** (`sslmode=require&sslaccept=strict` without `sslcert`) fails with untrusted root CA; adding `sslcert` passes for both runtime (`nbk_app_runtime`) and migrator (`postgres`).
  - Container registers the public CA in `/usr/local/share/ca-certificates/` and sets `NODE_EXTRA_CA_CERTS=/app/infra/postgres/certs/prod-ca-2021.crt`. Never disable certificate verification.
- **Restricted DB Role (Created & Verified):** [`infra/postgres/02-restricted-runtime-role.sql`](../../infra/postgres/02-restricted-runtime-role.sql) creates `nbk_app_runtime` (`rolsuper=false`, `rolbypassrls=false`, `rolcreatedb=false`, `rolcreaterole=false`, `ownedTables=0`). Verified through `:6543`: `audit_logs INSERT` allowed; `audit_logs UPDATE/DELETE`, `CREATE TABLE`, `_prisma_migrations SELECT/INSERT`, and `SET ROLE postgres` all denied (`42501`). Never run the hosted API as `postgres`.
- **Supabase Data API Lockdown (Verified):** All table, sequence, and `CREATE` privileges on schema `public` were revoked from `anon`, `authenticated`, and `PUBLIC`, including `ALTER DEFAULT PRIVILEGES`. Verified remaining `anon`/`authenticated` grants in `public`: **`0`**. Frontend/mobile clients access data **strictly through NestJS**.
- **Staging Account Safeguards:** [`prisma/seed/staging-accounts.ts`](../../prisma/seed/staging-accounts.ts) hard-blocks `NODE_ENV=production`, requires `ALLOW_STAGING_TEST_ACCOUNTS=true`, requires `STAGING_EXPECTED_DB_SUBSTRING` in `NODE_ENV=staging` (e.g. `pkjoislvtjnunjnkfvwl`), reads strong passwords (`>= 12` chars) solely from env vars, and stores generated credentials only in Git-ignored `.env.staging.accounts.local`.
- **500 MB Budget:** Avoid inserting large vector embeddings on the free tier until capacity is planned.

---

## 4. Cross-Origin Cookies, HTTPS, CORS & Rate Limiting

- **HTTPS & Proxy:** Render terminates TLS and forwards `X-Forwarded-For`; `TRUST_PROXY=1` is configured in `render.yaml` so `@Throttle` rate limiting and `audit_logs` see real client IPs instead of the load balancer IP.
- **Cross-Origin Cookie Reality (`*.vercel.app` ↔ `*.onrender.com`):**
  - `onrender.com` and `vercel.app` are **separate registrable sites** on the Public Suffix List.
  - `SameSite=Lax` cookies are **NOT sent** on cross-site `POST /api/v1/auth/refresh` requests!
  - **Recommended Solution A (Best Security):** Configure Member 4's frontend hosting (e.g., Vercel `rewrites` / Netlify `_redirects`) to proxy `/api/*` → `https://<render-service>.onrender.com/api/*`. That makes requests **same-origin**, keeps `AUTH_COOKIE_SAME_SITE=lax`, and works in Safari/Incognito!
  - **Alternative Solution B (Zero Proxy):** Keep `AUTH_REFRESH_COOKIE_ENABLED=true`, use the JSON body `refreshToken` transport for refresh calls (already implemented!), and store cautiously — OR set `AUTH_COOKIE_SAME_SITE=none` + `AUTH_COOKIE_SECURE=true` with exact `CORS_ALLOWED_ORIGINS` (note Safari/Incognito may still block third-party cookies!).
- **CSRF Defense:** Already enforced in `AuthController.refresh()` (blocks `Sec-Fetch-Site: cross-site` and untrusted/missing `Origin` on cookie refreshes).
- **CORS:** Exact HTTPS origins ONLY — never `*`.
- **Argon2id RAM Tuning:** Free-tier containers have 512 MB RAM. `.env.staging.example` / `render.yaml` set `ARGON2_MEMORY_COST_KIB=32768` (32 MB) to prevent OOM on concurrent logins.

---

## 5. Exact Deployment Commands (Execute ONLY After Approval)

```powershell
# 1. Build container locally to verify (optional sanity check)
docker build -f apps/api/Dockerfile -t nbk-globaltrade-api .

# 2. Apply migrations to SHARED DEV Supabase DB (using DIRECT_URL, never local DB!)
$env:DATABASE_URL="<supabase-pooled-url>"
$env:DIRECT_URL="<supabase-direct-url>"
npm run prisma:migrate:deploy

# 3. Seed reference data + roles (SAFE: NODE_ENV=staging, SEED_DEMO_DATA=false first)
#    Only run SEED_DEMO_DATA=true if you want fictional buyer/supplier orgs & sample products on shared dev.
$env:NODE_ENV="staging"
$env:SEED_DEMO_DATA="true"
npm run db:seed

# 4. Bootstrap the 4 verified synthetic staging accounts (passwords via env vars ONLY!)
$env:ALLOW_STAGING_TEST_ACCOUNTS="true"
$env:STAGING_BUYER_PASSWORD="<strong-random-password-1>"
$env:STAGING_SUPPLIER_PASSWORD="<strong-random-password-2>"
$env:STAGING_ADMIN_PASSWORD="<strong-random-password-3>"
$env:STAGING_VERIFIER_PASSWORD="<strong-random-password-4>"
npm run db:seed:staging
# Immediately unset ALLOW_STAGING_TEST_ACCOUNTS and STAGING_*_PASSWORD after completion.

# 5. API Build & Start Commands (if using Node native runtime instead of Dockerfile)
# Build: npm ci && npm run prisma:generate && npm run build
# Start: node apps/api/dist/main.js
```

---

## 6. Required Environment Variables (Names Only — NO Values)

`NODE_ENV`, `API_HOST`, `PORT` (injected by host), `TRUST_PROXY`, `API_GLOBAL_PREFIX`, `LOG_LEVEL`, `HTTP_BODY_LIMIT`, `SWAGGER_ENABLED`, `SWAGGER_PATH`, `NODE_EXTRA_CA_CERTS`, `DATABASE_URL`, `DIRECT_URL`, `JWT_ACCESS_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`, `JWT_ACCESS_TTL_SECONDS`, `JWT_REFRESH_TTL_SECONDS`, `AUTH_REFRESH_COOKIE_ENABLED`, `AUTH_REFRESH_COOKIE_NAME`, `AUTH_COOKIE_SECURE`, `AUTH_COOKIE_SAME_SITE`, `AUTH_REGISTRATION_MODE`, `AUTH_REGISTRATION_ALLOWED_EMAILS`, `ARGON2_MEMORY_COST_KIB`, `ARGON2_TIME_COST`, `ARGON2_PARALLELISM`, `CORS_ALLOWED_ORIGINS`, `APP_PUBLIC_WEB_URL`, `EMAIL_PROVIDER`, `BREVO_API_KEY`, `BREVO_SENDER_NAME`, `SMTP_FROM_ADDRESS`, `SEED_DEMO_DATA`, `ALLOW_STAGING_TEST_ACCOUNTS`.

Full template: [`.env.staging.example`](../../.env.staging.example).

---

## 7. Security Caveats & Current Blockers

1. **PostgreSQL RLS NOT yet active:** Application-level tenant isolation is enforced and negative-tested (`3/3` E2E suites), **but** PostgreSQL RLS policies and restricted runtime role enforcement are planned for Phase 3 ([`docs/database/POSTGRESQL_RLS_PHASE3.md`](../database/POSTGRESQL_RLS_PHASE3.md)).
2. **Prisma CLI advisories:** `npm audit --omit=dev` retains `4` high advisories (2 root CVEs) exclusively in CLI-only `@prisma/config@6.19.3` (`deepmerge-ts`, `effect`); **0** runtime HTTP advisories ([`PHASE1_SECURITY_AUDIT.md`](../architecture/PHASE1_SECURITY_AUDIT.md)).
3. **GitHub repository visibility:** Currently **`public`** (`PRIVATE=False`). Consider switching to **Private** before shared deployment and verify **Actions** tab (`TOTAL_RUNS=0`).
4. **Member 4 frontend origin unknown:** Exact HTTPS URL of Member 4's deployed frontend is needed to lock down `CORS_ALLOWED_ORIGINS` and `APP_PUBLIC_WEB_URL`.
5. **Verified sender domain for SMTP:** Resend requires a verified domain to email arbitrary team members; Brevo free tier or Mailtrap Sandbox works without a custom domain.
6. **Approval required before:** deploying the Render web service, creating a Brevo account/API key, changing GitHub visibility, or merging into `main`. (Supabase migrations, Data API lockdown, `nbk_app_runtime` role, and synthetic staging accounts are already completed on `pkjoislvtjnunjnkfvwl`.)
