# TradeSphere — Phase 07A Frontend Monorepo Integration

## 1. Repository Layout

- **Integration Monorepo:** `/Users/bhavikesh/Documents/Sem_5/TradeSphere-integration` (branch `integration/member-4-phase7a`, based on `origin/feature/member-1-core-backend`)
- **Frontend:** `apps/web/` (Next.js 16 + React 19 + TypeScript + Tailwind CSS v4)
- **Core Backend:** `apps/api/` (NestJS + Prisma, Member 1)
- **Shared Contracts:** `packages/contracts/` (`ApiSuccessResponse<T>`, `ApiErrorResponse`, `endpoints.ts`, `fixtures/`)
- **Placeholder Boundaries:** `services/intelligence/` (Member 2), `apps/api/src/trade/` (Member 3)

## 2. Local Setup & Environment Variables

```bash
# 1. Start infrastructure (requires Docker / OrbStack running)
docker compose up -d
npm ci
npm run prisma:generate && npm run prisma:migrate:deploy && npm run db:seed
npm run start:api

# 2. Start frontend on port 3001 (allowed in API CORS_ALLOWED_ORIGINS)
cd apps/web
cp .env.example .env.local
pnpm install --frozen-lockfile
pnpm dev -- --port 3001
```

Environment variable names (no secret values):
- `NEXT_PUBLIC_API_BASE_URL` (default `http://127.0.0.1:3000/api/v1`)
- `NEXT_PUBLIC_API_MODE` (`"mock"` | `"api"`)

## 3. Confirmed vs. Unsupported Endpoints

| Domain | Frontend Operation | Actual Backend Endpoint | Status |
| --- | --- | --- | --- |
| Auth | Login / Refresh / Logout / Me | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | Implemented in `apps/api` (requires local DB + Docker) |
| Organizations | Get / Update Org | `GET /organizations/:id`, `PATCH /organizations/:id` | Implemented in `apps/api` |
| Catalog | List / Detail / Create / Update | `GET /products`, `GET /products/:id`, `POST/PATCH /organizations/:id/products` | Implemented in `apps/api` |
| Admin | List / Review Verifications | `GET /admin/verifications`, `POST /admin/verifications/:id/reviews` | Implemented in `apps/api` |
| Overview | Aggregated KPIs | — | Unavailable in `api` mode |
| Discovery Partners | Supplier / Buyer search | — | Unavailable in `api` mode |
| Market Intel | Research query | — | Unavailable in `api` mode |
| Trade Ops | RFQs, Quotes, Orders, Compliance, Logistics, Finance | `/trade/*` placeholders | Unavailable in `api` mode |
| AI Workspace | Agent runs & approvals | `/internal/ai/*` placeholders | Unavailable in `api` mode |

## 4. Contract Differences & Client Alignment

- `src/lib/api/client.ts` unwraps `ApiSuccessResponse<T>` (`{ success: true, data, meta }`), parses `ApiErrorResponse` (`{ success: false, error: { code, message, details, requestId } }`), attaches `X-Organization-Id`, and serializes concurrent `POST /auth/refresh` calls via a single-flight mutex to prevent refresh-token reuse revocation.
- Access tokens are stored strictly in memory in `api` mode (never `localStorage`).

## 5. Verification Commands

```bash
cd apps/web
pnpm typecheck
pnpm lint
npx next build --webpack
```
