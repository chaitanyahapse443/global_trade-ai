# TradeSphere Frontend — Phase 06 API Contract Requirements

This document records the proposed AI Workspace & Agent Run contracts and aligns with Member 1's confirmed contracts in `packages/contracts/src/endpoints.ts`.

Base URL: `${NEXT_PUBLIC_API_BASE_URL}` (default `http://localhost:3001/api/v1`).

## 1. Confirmed Gateway Endpoints (`Member 1`)

- `POST /api/v1/admin/verifications/{verificationId}/reviews` (`IMPLEMENTED` in `feature/member-1-core-backend`)
- `GET /api/v1/auth/me`, `GET /api/v1/organizations`, `GET /api/v1/products` (`IMPLEMENTED` in `feature/member-1-core-backend`)

## 2. Proposed Agentic AI Endpoints (`Member 2` via `Member 1` Gateway)

- **`POST /api/v1/agents/runs`**: Start an agent workflow run (`StartAgentRunInput`) -> `201 AgentRunRecord`.
- **`GET /api/v1/agents/runs`**: List tenant-scoped `AgentRunRecord[]`.
- **`GET /api/v1/agents/runs/{runId}`**: Retrieve `AgentRunRecord` (public steps, findings, evidence, pending approval; never private reasoning).
- **`POST /api/v1/agents/runs/{runId}/cancel`**: Cancel non-terminal run -> `AgentRunRecord`.
- **`GET /api/v1/agents/approvals`**: List pending/recent `AgentApprovalRequest[]` for the active organization.
- **`POST /api/v1/agents/approvals/{approvalId}/decision`**: Submit `{ decision: "approved" | "rejected" | "changes_requested", draft_note?, reviewer_notes }`. Gateway validates role, resource version, and expiry (`409 Conflict` on stale/duplicate decision).

## 3. Proposed Admin Endpoints (`Member 1`)

- **`GET /api/v1/admin/overview`**: Returns verification queue and append-only audit activity for `PLATFORM_ADMIN`.
