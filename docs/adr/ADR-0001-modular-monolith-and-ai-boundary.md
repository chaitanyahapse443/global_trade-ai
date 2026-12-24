# ADR-0001: Modular NestJS Monolith with Separately Deployable AI Service Boundary

- **Status:** Accepted
- **Date:** 2026-12-24
- **Owner:** Member 1

## Context

NBK GlobalTrade.ai will evolve into a multi-tenant B2B import-export SaaS spanning 20+ capabilities across 4 parallel developers. Starting immediately with 10+ distributed microservices introduces high operational overhead (service discovery, distributed transactions, network serialization, multi-repo drift) before domain boundaries are validated.

## Decision

1. Build the core transactional backend as a **modular NestJS monolith** (`apps/api`) with explicit domain module boundaries:
   - `src/core/` — Configuration, Prisma DB, health probes (Member 1)
   - `src/common/` — Logging, correlation IDs, exception filter, shared utilities (Member 1)
   - `src/integrations/` — Object storage, SMTP/email, and scoped AI client adapters (Member 1)
   - `src/trade/` — RFQs, quotes, orders, docs, compliance, logistics, payments (Member 3)
2. Keep the AI/agentic intelligence workload as a **separately deployable service** (`services/intelligence`, owned by Member 2) communicating strictly over scoped, authenticated HTTP APIs.
3. Share API contracts, constants, and sample fixtures via `packages/contracts`.

## Consequences

- **Positive:** Fast local onboarding, ACID transactions across core entities, clear ownership boundaries, zero unnecessary cloud bills during Phase 1, easy extraction of modules to standalone services when scaling requires it.
- **Negative:** Requires disciplined PR review to enforce module import boundaries.
