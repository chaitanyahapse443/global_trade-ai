# Implemented Endpoint Inventory (Phase 2 — Generated from OpenAPI)

- **Source:** [`openapi.v1.json`](openapi.v1.json) (generated directly from compiled `apps/api`)
- **OpenAPI Paths:** 52
- **Total Operations:** 60
- **Baseline Commit:** `5234e07809d788ec987fe57d189f3c06417af98b`

## Implemented (Live in Phase 2)

| Method | Path | Tag | Auth | Summary |
| --- | --- | --- | --- | --- |
| `PATCH` | `/api/v1/admin/users/{userId}/status` | Users | Bearer JWT | Suspend, deactivate, or reactivate a user account (PLATFORM_ADMIN) |
| `GET` | `/api/v1/admin/verifications` | Business Verification | Bearer JWT | List verification review queue (platform reviewers only) |
| `POST` | `/api/v1/admin/verifications/{verificationId}/reviews` | Business Verification | Bearer JWT | Record verification review decision (cannot self-approve own org) |
| `POST` | `/api/v1/auth/change-password` | Authentication | Bearer JWT | Change password for authenticated user (revokes other sessions) |
| `POST` | `/api/v1/auth/forgot-password` | Authentication | Public | Request a password reset email (enumeration-safe) |
| `POST` | `/api/v1/auth/login` | Authentication | Public | Authenticate with email/password and issue token pair |
| `POST` | `/api/v1/auth/logout` | Authentication | Bearer JWT | Revoke the current session |
| `POST` | `/api/v1/auth/logout-all` | Authentication | Bearer JWT | Revoke all active sessions for the current user |
| `GET` | `/api/v1/auth/me` | Authentication | Bearer JWT | Return authenticated user summary, platform roles, and memberships |
| `POST` | `/api/v1/auth/refresh` | Authentication | Public | Rotate refresh token and issue a new access token |
| `POST` | `/api/v1/auth/register` | Authentication | Public | Register a new user account (sends verification email) |
| `POST` | `/api/v1/auth/resend-verification` | Authentication | Public | Resend email verification link (enumeration-safe) |
| `POST` | `/api/v1/auth/reset-password` | Authentication | Public | Reset password using single-use token (revokes all sessions) |
| `POST` | `/api/v1/auth/verify-email` | Authentication | Public | Verify email address using single-use verification token |
| `GET` | `/api/v1/categories` | Product Catalog | Public | List active hierarchical product categories |
| `GET` | `/api/v1/health/live` | Health | Public | Liveness probe (does not query external dependencies) |
| `GET` | `/api/v1/health/ready` | Health | Public | Readiness probe (checks PostgreSQL connectivity and pgvector) |
| `POST` | `/api/v1/organizations` | Organizations | Bearer JWT | Create organization and assign creator as ORG_OWNER |
| `GET` | `/api/v1/organizations` | Organizations | Bearer JWT | List organizations accessible to the current user |
| `POST` | `/api/v1/organizations/invitations/accept` | Organizations | Bearer JWT | Accept an organization invitation token |
| `GET` | `/api/v1/organizations/{organizationId}` | Organizations | Bearer JWT | Get organization details (active member only) |
| `PATCH` | `/api/v1/organizations/{organizationId}` | Organizations | Bearer JWT | Update organization profile |
| `POST` | `/api/v1/organizations/{organizationId}/addresses` | Organizations | Bearer JWT |  |
| `DELETE` | `/api/v1/organizations/{organizationId}/addresses/{addressId}` | Organizations | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/bank-references` | Business Verification | Bearer JWT | Store safe bank verification reference (no raw bank credentials) |
| `PUT` | `/api/v1/organizations/{organizationId}/categories` | Organizations | Bearer JWT |  |
| `GET` | `/api/v1/organizations/{organizationId}/factories` | Organizations | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/factories` | Organizations | Bearer JWT |  |
| `PATCH` | `/api/v1/organizations/{organizationId}/factories/{factoryId}` | Organizations | Bearer JWT |  |
| `DELETE` | `/api/v1/organizations/{organizationId}/factories/{factoryId}` | Organizations | Bearer JWT |  |
| `PUT` | `/api/v1/organizations/{organizationId}/identifiers` | Organizations | Bearer JWT | Save business identifier (format validation only; NOT official government verification) |
| `POST` | `/api/v1/organizations/{organizationId}/invitations` | Organizations | Bearer JWT |  |
| `GET` | `/api/v1/organizations/{organizationId}/members` | Organizations | Bearer JWT |  |
| `DELETE` | `/api/v1/organizations/{organizationId}/members/{membershipId}` | Organizations | Bearer JWT |  |
| `PATCH` | `/api/v1/organizations/{organizationId}/members/{membershipId}/roles` | Organizations | Bearer JWT |  |
| `GET` | `/api/v1/organizations/{organizationId}/products` | Product Catalog | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/products` | Product Catalog | Bearer JWT |  |
| `GET` | `/api/v1/organizations/{organizationId}/products/{productId}` | Product Catalog | Bearer JWT |  |
| `PATCH` | `/api/v1/organizations/{organizationId}/products/{productId}` | Product Catalog | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/products/{productId}/archive` | Product Catalog | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/products/{productId}/certificates` | Product Catalog | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/products/{productId}/hs-candidates` | Product Catalog | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/products/{productId}/hs-candidates/{candidateId}/review` | Product Catalog | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/products/{productId}/media` | Product Catalog | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/products/{productId}/packaging` | Product Catalog | Bearer JWT |  |
| `PUT` | `/api/v1/organizations/{organizationId}/products/{productId}/pricing-tiers` | Product Catalog | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/products/{productId}/publish` | Product Catalog | Bearer JWT |  |
| `PUT` | `/api/v1/organizations/{organizationId}/products/{productId}/specifications` | Product Catalog | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/products/{productId}/unpublish` | Product Catalog | Bearer JWT |  |
| `PUT` | `/api/v1/organizations/{organizationId}/trade-countries` | Organizations | Bearer JWT |  |
| `PUT` | `/api/v1/organizations/{organizationId}/trade-profile` | Organizations | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/verifications` | Business Verification | Bearer JWT | Create a draft business verification application |
| `GET` | `/api/v1/organizations/{organizationId}/verifications` | Business Verification | Bearer JWT |  |
| `GET` | `/api/v1/organizations/{organizationId}/verifications/{verificationId}` | Business Verification | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/verifications/{verificationId}/documents` | Business Verification | Bearer JWT |  |
| `POST` | `/api/v1/organizations/{organizationId}/verifications/{verificationId}/submit` | Business Verification | Bearer JWT |  |
| `GET` | `/api/v1/products` | Product Catalog | Public | Search and filter PUBLISHED catalog products |
| `GET` | `/api/v1/products/{productId}` | Product Catalog | Public | Retrieve a single PUBLISHED product (drafts are never exposed) |
| `GET` | `/api/v1/users/me` | Users | Bearer JWT | Get current authenticated user profile |
| `PATCH` | `/api/v1/users/me` | Users | Bearer JWT | Update current user profile (no role/status mass assignment) |

## Pending (NOT Implemented Yet)

| Area | Owner | Proposed Prefix / Endpoints |
| --- | --- | --- |
| Full S3 presigned upload/download API | Member 1 (Phase 3) | `POST /api/v1/files/presign-upload`, download endpoints |
| Notifications delivery & read API | Member 1 (Phase 3) | `GET /api/v1/notifications` |
| Audit-log query API | Member 1 (Phase 3) | `GET /api/v1/organizations/:id/audit-logs` |
| Scoped internal AI enrichment endpoints | Member 1 / Member 2 | `/api/v1/internal/ai/*` |
| Agentic AI, HS finder, market intel, risk, negotiation | Member 2 | `services/intelligence/` |
| RFQs, quotes, orders, docs, compliance, logistics, payments | Member 3 | `/api/v1/trade/*` |
