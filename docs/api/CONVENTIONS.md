# API Conventions & Endpoint Catalog (v1)

- **Base URL (local dev):** `http://127.0.0.1:3000/api/v1`
- **Swagger UI (local dev):** `http://127.0.0.1:3000/api/docs`
- **OpenAPI JSON:** `http://127.0.0.1:3000/api/docs-json`
- **Source of truth:** `packages/contracts/src/endpoints.ts`

## Versioning & Formatting Rules

- URI major versioning: `/api/v1/...`. Breaking changes require `/api/v2/...`.
- Identifiers: UUIDv4 strings (`id`, `organizationId`, `userId`, `productId`).
- Timestamps: ISO-8601 UTC strings (`2026-12-24T10:00:00.000Z`).
- Monetary amounts & exact quantities: Decimal strings (e.g. `"3.8500"`) paired with ISO 4217 currency code (`"USD"`).
- Countries: ISO 3166-1 alpha-2 (`"IN"`, `"US"`, `"DE"`).
- Pagination: Query `?page=1&limit=20&sortBy=createdAt&sortOrder=desc`, response includes `items[]` + `pagination`.
- Correlation ID: Every request accepts/returns `X-Request-Id`.
- Idempotency: Mutating endpoints (Phase 2+) accept `Idempotency-Key`.

## Standardized Error Envelope

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [{ "field": "moqQuantity", "issue": "Must be greater than zero." }],
    "requestId": "req-uuid",
    "timestamp": "2026-12-24T10:00:00.000Z",
    "path": "/api/v1/..."
  }
}
```

## Implemented vs Proposed Endpoints

- **IMPLEMENTED (Phase 1):**
  - `GET /api/v1/health/live`, `GET /api/v1/health/ready`
- **IMPLEMENTED (Phase 2 — Member 1):**
  - Authentication (`/api/v1/auth/*`): `register`, `verify-email`, `resend-verification`, `login`, `refresh`, `logout`, `logout-all`, `forgot-password`, `reset-password`, `change-password`, `me`
  - Users: `GET/PATCH /api/v1/users/me`, `PATCH /api/v1/admin/users/:userId/status`
  - Organizations: `POST/GET /api/v1/organizations`, `GET/PATCH /api/v1/organizations/:id`, addresses, identifiers (format-only), trade-profile, trade-countries, categories, factories CRUD, members, invitations (create + accept), role updates & member removal (final-owner protected)
  - Business Verification: org draft/list/get/documents/submit/bank-references, admin review queue & review decisions (self-approval blocked)
  - Product Catalog: public `GET /api/v1/categories`, `GET /api/v1/products`, `GET /api/v1/products/:id` (`PUBLISHED` only); tenant-scoped CRUD, publish/unpublish/archive, specs, media, certificates, packaging, pricing tiers (overlap-checked), HS code candidates & human review
- **PROPOSED (Phase 3 / Member 2 / Member 3 — NOT implemented yet):**
  - Full S3 presigned file upload/download, notifications, audit-log query endpoints (Phase 3)
  - Internal AI boundary (`Member 1` / `Member 2`)
  - Trade modules (`Member 3`). See `packages/contracts/src/endpoints.ts` for the full catalog.
