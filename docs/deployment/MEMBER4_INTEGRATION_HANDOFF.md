# Member 4 Frontend Integration Handoff Package (Phase 2 Shared Dev)

- **Backend Baseline:** `5234e07809d788ec987fe57d189f3c06417af98b` (`feature/member-1-core-backend`)
- **Frontend Branch / PR:** `feature/member-4-frontend-submission` ([PR #1](https://github.com/chaitanyahapse443/global_trade-ai/pull/1)) — **Member 4 source code untouched**
- **Confirmed Stacks:** Next.js App Router (TypeScript, Tailwind CSS) · React Native + Expo (TypeScript)
- **Confirmed Local Frontend Origins:** `http://localhost:3001`, `http://127.0.0.1:3001` *(frontend not hosted yet)*
- **OpenAPI Spec (live-generated):** [`../api/openapi.v1.json`](../api/openapi.v1.json) (`52` paths / `60` operations)
- **Endpoint Inventory:** [`../api/ENDPOINT_INVENTORY.md`](../api/ENDPOINT_INVENTORY.md)
- **Shared Contracts & Fixtures:** [`../../packages/contracts/`](../../packages/contracts/)

---

## 1. API Base URLs
- **Local Docker Backend:** `http://127.0.0.1:3000/api/v1` (Swagger: `http://127.0.0.1:3000/api/docs`)
- **Shared Database Status:** Supabase project `pkjoislvtjnunjnkfvwl` (`eu-central-1`) is **migrated (3/3), Data-API-locked (`0` `anon`/`authenticated` grants), seeded idempotently with synthetic records, and verified through restricted role `nbk_app_runtime` using strict `prod-ca-2021.crt` TLS verification.**
- **Hosted Shared Dev Backend:** *Render web service is NOT deployed yet — live HTTPS URL will be provided after Render deployment approval & verification.*

> **Cold-start warning:** Render Free spins down after **15 minutes** idle (~1 min wake-up). Show a loading indicator on initial connection or probe `GET /api/v1/health/live`.

---

## 2. Web Architecture — Next.js Same-Origin API Proxy (Recommended)

In `next.config.mjs` (or `next.config.ts`) — **Member 4 configures this in their own branch**:
```js
const nextConfig = {
  async rewrites() {
    const apiOrigin = process.env.API_INTERNAL_ORIGIN; // e.g. http://127.0.0.1:3000 or hosted HTTPS URL
    return [{ source: '/api/v1/:path*', destination: `${apiOrigin}/api/v1/:path*` }];
  },
};
```
**Why this matters:**
- Proxying `/api/v1/*` keeps requests **same-origin** in the browser (eliminates third-party cookie blocking in Safari/Incognito!).
- Preserves API paths and `Set-Cookie` headers cleanly.
- **Exact refresh cookie attributes issued by backend:**
  - `HttpOnly` (JS cannot read it)
  - `SameSite=Lax`
  - `Secure=true` for hosted HTTPS (`false` for local HTTP dev ONLY)
  - **Host-only** (NO `Domain` attribute)
  - `Path=/api/v1/auth`
- **CSRF note:** Cookie-based `POST /api/v1/auth/refresh` checks `Sec-Fetch-Site !== 'cross-site'` and requires `Origin` (or `Referer` origin) matching `CORS_ALLOWED_ORIGINS` / `APP_PUBLIC_WEB_URL` (`403` otherwise). Configure `http://localhost:3001,http://127.0.0.1:3001` locally, and add the exact hosted frontend origin once deployed.

---

## 3. Mobile Architecture — React Native + Expo (Direct HTTPS)
- Call the hosted HTTPS API URL directly (`Authorization: Bearer <accessToken>`).
- Pass `{ "refreshToken": "..." }` in the **JSON request body** to `POST /api/v1/auth/refresh`.
- **No browser `Origin` header is required** for JSON-body mobile refresh requests.
- Store `refreshToken` strictly inside **`expo-secure-store`** (OS Keychain / Keystore). Keep short-lived `accessToken` (`900s`) in memory.
- Full token rotation, reuse detection, session revocation, throttling, and RBAC apply identically.

---

## 4. CRITICAL: Single-Flight Refresh Deduplication
Every `POST /api/v1/auth/refresh` rotates the refresh token and enables **reuse detection**. Two simultaneous refresh calls using the same token will revoke the **entire session family (`401`)**.

Always share a **single in-flight refresh promise** across concurrent API calls, and redirect to login if refresh returns `401`.

---

## 5. Standard Headers & Error Envelope
- `Authorization: Bearer <accessToken>` on all private endpoints.
- `X-Organization-Id: <uuid>` (must match `:organizationId` URL param when both are present — mismatch returns `400`).
- Every error uses the standard JSON envelope (`success: false`, `error: { code, message, details?, requestId, timestamp, path }`).

---

## 6. Implemented vs. Pending Scope
- **LIVE in Phase 2 (`52` paths / `60` operations):** Health, full Auth (`11` endpoints), Users (`GET/PATCH /users/me`, admin status), Organizations (CRUD, addresses, format-only identifiers, trade profile/countries/categories, factories, members, invitations), Business Verification (draft, doc attach, submit, safe bank refs, admin review), Product Catalog (public `PUBLISHED` discovery, tenant CRUD, publish/unpublish/archive, specs, media, certs, packaging, overlap-checked pricing tiers, `HUMAN`-only HS candidates + review).
- **NOT LIVE YET (keep UI mocked / feature-flagged):**
  - Full S3 presigned file upload/download API (Phase 3)
  - Notifications & audit-log query API (Phase 3)
  - AI workflows, HS finder, market intelligence, negotiation (Member 2)
  - RFQs, quotes, orders, docs, compliance, logistics, payments (Member 3)

---

## 7. Synthetic Staging Test Accounts (Bootstrapped — Delivered Out-of-Band ONLY)
The four verified synthetic identities are already seeded on shared Supabase (`pkjoislvtjnunjnkfvwl`) and verified end-to-end against `nbk_app_runtime`. Member 1 will deliver passwords **out-of-band** (never in Git/PRs/chat):
- `buyer@staging.nbk-globaltrade.test` (`ORG_OWNER`, `ORG_BUYER`)
- `supplier@staging.nbk-globaltrade.test` (`ORG_OWNER`, `ORG_SUPPLIER`)
- `admin@staging.nbk-globaltrade.test` (`PLATFORM_ADMIN`)
- `verifier@staging.nbk-globaltrade.test` (`PLATFORM_VERIFIER`)

**Important rules:** Synthetic data only · `GET /products` price filter requires `currencyCode` · ordinary users cannot submit `AI_SUGGESTED`/`modelVersion`/`confidence` (`400`) · identifiers return `officiallyVerified: false` · Supabase Data API (`anon`/`authenticated`) is locked down — all access must go through NestJS · PostgreSQL RLS is NOT active yet (Phase 3) · shared dev registration is restricted via `AUTH_REGISTRATION_MODE=allowlist`.
