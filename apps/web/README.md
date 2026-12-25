# TradeSphere Web Frontend (`apps/web`)

Enterprise B2B international trade operating system web interface (Member 4).

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + `lucide-react` icons
- **Font:** Inter (`next/font/google`)

## Getting Started

```bash
cd apps/web
cp .env.example .env.local
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Modes

- `NEXT_PUBLIC_API_MODE=mock` (default): Uses isolated development-only mock personas and centralized fixtures (`src/lib/auth/mock-session.ts`, `src/lib/fixtures/`). Never used as a silent fallback when API mode is active. No backend URL is required in mock mode.
- `NEXT_PUBLIC_API_MODE=api`: Browser requests use the same-origin proxy at `/api/v1/*` (`src/app/api/v1/[...path]/route.ts`), which forwards requests to `BACKEND_API_ORIGIN/api/v1/*` (preserving `Authorization`, `Cookie`, `X-Organization-Id`, and multiple `Set-Cookie` headers).
  - `BACKEND_API_ORIGIN` is a server-only variable (origin without `/api/v1`, e.g. `https://backend.example.com`) evaluated at **request time** (not build time).
  - `NEXT_PUBLIC_API_BASE_URL` is deprecated and ignored in favor of same-origin `/api/v1`.

## Quality Checks

```bash
pnpm typecheck
pnpm lint
pnpm build
```
