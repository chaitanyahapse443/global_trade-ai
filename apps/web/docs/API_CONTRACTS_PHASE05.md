# TradeSphere Frontend — Phase 05 API Contract Requirements

This document defines the proposed request and response schemas consumed by `apps/web` for Orders, Compliance, Documents, Logistics, and Sandbox Milestone Settlement when `NEXT_PUBLIC_API_MODE=api`. Shared contracts in `packages/contracts/` remain owned by Member 1 / Member 3.

Base URL: `${NEXT_PUBLIC_API_BASE_URL}` (default `http://localhost:3001/api/v1`).

## 1. Orders (`Member 3`)

- **`GET /api/v1/orders`**: Buyer/Supplier-scoped list of `OrderRecord[]`.
- **`GET /api/v1/orders/{id}`**: `OrderRecord` including immutable accepted quotation snapshot (`agreedUnitPrice`, `agreedTotalAmount`, `agreedAmountMinorUnits`, `currency`, `incoterm`, `namedPlace`, `paymentTerms`) and `timeline[]`.
- **`PATCH /api/v1/orders/{id}`**: Request `{ "status": OrderStatus }`. Enforces valid backend transitions (`confirmed -> in_production -> ready_for_shipment -> shipped -> delivered -> completed`).

## 2. Compliance & Documents (`Member 3`)

- **`GET /api/v1/orders/{id}/compliance`**: `OrderComplianceRecord` with `checks[]` (`not_checked | pending_review | review_required | potential_match | reviewed | unavailable`) and `documents[]`.
- **`POST /api/v1/orders/{id}/documents`**: Submits document metadata / upload reference; creates a new `version` and sets `reviewStatus: "submitted"` (never auto-accepted).
- **`PATCH /api/v1/orders/{id}/compliance`**: Authorized reviewer action (`accepted` | `changes_requested` + `reviewer_notes`). Suppliers cannot approve their own documents.

## 3. Logistics & Shipments (`Member 3`)

- **`GET /api/v1/shipments`** & **`GET /api/v1/shipments/{id}`**: Returns `ShipmentRecord` with explicit `provenance` (`SIMULATED` or carrier source), `isStale` indicator, `hasException`, and `events[]` (`isActual`, `source`).

## 4. Sandbox Milestone Settlement (`Member 3`)

- **`GET /api/v1/orders/{id}/settlement`**: `SandboxSettlementRecord` using integer minor units (`agreedAmountMinorUnits`, `simulatedFundedMinorUnits`, `simulatedReleasedMinorUnits`) and `milestones[]`.
- **`POST /api/v1/orders/{id}/settlement/milestones/{milestoneId}/approve`**: Human approval (Buyer / Admin). Blocked by missing evidence, unmet prerequisite, or active dispute/hold.
- **`POST /api/v1/orders/{id}/settlement/milestones/{milestoneId}/simulate-release`**: Idempotent simulated release; rejects duplicates and releases exceeding `simulatedFundedMinorUnits`.

## Unresolved Contract Questions

1. Exact presigned S3 upload/download flow for `POST /api/v1/orders/{id}/documents` (Member 1 storage ownership).
2. Whether `OrderRecord` minor-unit currency precision varies by ISO currency (e.g., 2 vs 3 decimals) or uses decimal strings across all Member 3 endpoints.
