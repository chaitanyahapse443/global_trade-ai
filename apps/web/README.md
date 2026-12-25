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

- `NEXT_PUBLIC_API_MODE=mock` (default): Uses isolated development-only mock personas and centralized fixtures (`src/lib/auth/mock-session.ts`, `src/lib/fixtures/`). Never used as a silent fallback when API mode is active.
- `NEXT_PUBLIC_API_MODE=api`: Connects exclusively to Member 1's authorized business API gateway configured via `NEXT_PUBLIC_API_BASE_URL`.

## Quality Checks

```bash
pnpm typecheck
pnpm lint
pnpm build
```
