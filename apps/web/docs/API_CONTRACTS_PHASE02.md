# TradeSphere Frontend — Phase 02 API Contract Requirements

This document records the expected request and response schemas consumed by `apps/web` when `NEXT_PUBLIC_API_MODE=api`. Shared contracts in `packages/contracts/` remain owned by Member 1 and have not been modified.

Base URL: `${NEXT_PUBLIC_API_BASE_URL}` (default `http://localhost:3001/api/v1`).

## Error Envelope (All Endpoints)

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Human-readable error summary",
  "request_id": "uuid",
  "field_errors": {
    "field_name": ["Error detail"]
  }
}
```

## 1. Authentication & Current User (`Member 1`)

- **`POST /auth/login`**
  - Request: `{ "email": "string", "password": "string" }`
  - Response `200`: `{ "access_token": "string?", "user": UserProfile, "organizations": OrganizationSummary[], "active_organization_id": "uuid?" }`
- **`GET /me`**
  - Response `200`: `{ "user": UserProfile, "organizations": OrganizationSummary[], "active_organization_id": "uuid?" }`
  - `401 Unauthorized`: Frontend clears session and redirects to `/login?reason=session_expired`.

## 2. Organization Profiles & Memberships (`Member 1`)

- **`GET /organizations/{id}`**
  - Response `200`: `OrganizationProfile` (`id`, `name`, `legalName`, `role`, `verificationStatus`, `countryCode`, `countryName`, `businessType`, `contactEmail`, `contactPhone`, `website`, `address`, `registrationIdentifiers[]`, `verificationDocuments[]`, `provenance`)
- **`PATCH /organizations/{id}`**
  - Request: `OrganizationUpdateInput` (`legalName`, `countryCode`, `countryName`, `businessType`, `contactEmail`, `contactPhone`, `website`, `address`)
  - Response `200`: Updated `OrganizationProfile`.

## 3. Product Catalog (`Member 1`)

- **`GET /products?q=&category=&country=`**
  - Response `200`: `ProductItem[]` (including `id`, `sku`, `name`, `category`, `supplierId`, `supplierName`, `countryCode`, `countryName`, `moq`, `moqUnit`, `indicativeUnitPrice` as decimal string, `currency`, `status`, `description`, `packaging`, `images[]`, `specifications[]`, `certificates[]`, `hsCodeCandidate`, `hsCodeSource`, `provenance`, `updatedAtIso`)
- **`GET /products/{id}`**
  - Response `200`: `ProductItem`
- **`POST /products`** (Supplier-authorized by backend)
  - Request: `ProductInput` (`sku`, `name`, `category`, `moq`, `moqUnit`, `indicativeUnitPrice`, `currency`, `status`, `description`, `packaging`, `specifications[]`, `certificates[]`)
  - Response `201`: Created `ProductItem`
- **`PATCH /products/{id}`** (Owning supplier-authorized by backend)
  - Request: `ProductInput`
  - Response `200`: Updated `ProductItem`

## 4. Dashboard Overview & Notifications (`Member 1 / Member 2 / Member 3`)

- **`GET /overview?organization_id={id}`**
  - Response `200`: `OverviewDashboardData` (`periodLabel`, `provenance`, `lastUpdatedIso`, `kpis[]`, `trendSeries[]`, `priorityQueue[]`, `recentOrders[]`, `aiInsight`)
- **`GET /notifications`**
  - Response `200`: `NotificationItem[]`
