# Phase 1 Dependency Security Audit & Remediation Report

- **Date:** 2026-12-24
- **Owner:** Member 1
- **Status:** Runtime HTTP dependencies remediated; **4 CLI-only high advisories remain unresolved** (see below). Do **not** claim zero-vulnerability clearance while these remain in `npm audit --omit=dev`.

## Summary (Before → After)

| Scope | Before (`NestJS 10` / `Zod 3`) | After (`NestJS 12` / `Zod 4`) |
| --- | --- | --- |
| Production audit (`npm audit --omit=dev`) | `16` (`4 moderate, 12 high, 0 critical`) | **`4` (`0 moderate, 4 high, 0 critical`)** |
| Full audit (incl. devDependencies) | `24` (`12 moderate, 12 high, 0 critical`) | **`11` (`7 moderate, 4 high, 0 critical`)** |

## Resolved Advisories (12 Production Packages Fixed)

Upgraded `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/testing` → `12.7.6`, `@nestjs/config` → `12.1.2`, `@nestjs/swagger` → `12.2.0`, `@types/express` → `5.0.6`, and `zod` → `4.6.7` (and removed unneeded direct `swagger-ui-express` dep).

Eliminated advisories in:
- `@nestjs/core` (`GHSA-36xv-jgw5-4q75`, injection, `<=11.1.17`)
- `@nestjs/platform-express` / `express` / `body-parser` (`GHSA-27r3-jxmh-p828`, `GHSA-v422-hmwv-36x6`)
- `multer` (9 DoS / bypass advisories fixed via `2.5.0`)
- `qs` (4 DoS / limit bypass advisories fixed via `6.17.2`)
- `js-yaml` (5 prototype pollution / DoS advisories fixed via `5.5.1`)
- `lodash` (`GHSA-r5fr-rjxr-66jc`, `GHSA-xxjr-mmjv-4gpg` — replaced by `es-toolkit`)
- `file-type` (`GHSA-5v7r-6r5c-r473`, `GHSA-j47w-4g3g-c36v` fixed via `22.3.0`)
- `zod` (`GHSA-mrhx-c7xc-m3w5`, memory exhaustion `<4.6.6` fixed via `4.6.7`)

## Unresolved Advisories (Production Tree — CLI-Only Exposure)

Why they appear in `--omit=dev`: `@prisma/client@6.19.3` declares `peerDependencies: { prisma: '*' }`, which causes npm to include the `prisma@6.19.3` CLI package in `--omit=dev`. `prisma@6.19.3` is the final `6.x` release.

| Package / Path | Advisory | Severity | Runtime Exposure | Mitigation & Remediation Plan |
| --- | --- | --- | --- | --- |
| `@prisma/client@6.19.3 -> prisma@6.19.3 -> @prisma/config@6.19.3 -> deepmerge-ts@7.1.5` | `GHSA-ggr8-5vv4-36mx` (stack exhaustion `<8.0.0`) | High | **None in HTTP request handling.** Used only when running `prisma` CLI config loading against trusted repo files. | Do not run `prisma` CLI on untrusted inputs. Track dedicated RFC/PR for Prisma 7/8 upgrade (driver adapter + `prisma.config.ts`). |
| `@prisma/client@6.19.3 -> prisma@6.19.3 -> @prisma/config@6.19.3 -> effect@3.21.0` | `GHSA-7589-6fvf-x4pw` (ReDoS `<=3.22.0`) | High | **None in HTTP request handling.** CLI-only config tooling. | Same as above — Prisma major upgrade evaluated in dedicated migration PR (do **not** run `npm audit fix --force`). |

## Unresolved Dev-Only Advisories (Moderate)

- `typescript-eslint` / `@typescript-eslint/*` / `minimatch` (7 moderate entries) — lint-time only, zero production runtime exposure. Will update alongside ESLint/typescript-eslint upgrade in Phase 2 tooling maintenance.
