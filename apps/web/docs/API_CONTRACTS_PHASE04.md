# TradeSphere Frontend — Phase 04 API Contract Requirements

This document defines the expected request and response schemas consumed by `apps/web` for RFQs, Quotations, Landed-Cost Comparison, Negotiation, and Quote Acceptance when `NEXT_PUBLIC_API_MODE=api`. Shared contracts in `packages/contracts/` remain owned by Member 1 / Member 3 and have not been modified.

Base URL: `${NEXT_PUBLIC_API_BASE_URL}` (default `http://localhost:3001/api/v1`).

## 1. RFQ Management (`Member 3`)

- **`GET /rfqs?q=&status=`**
  - Buyer receives RFQs owned by their organization; Supplier receives only non-draft RFQs where their organization is invited.
  - Response `200`: `RfqRecord[]`
- **`POST /rfqs`**
  - Request: `CreateRfqInput` (`productId?`, `productName`, `requirementDescription`, `quantity`, `unit`, `specificationsSummary`, `packagingRequirements`, `originCountryCode`, `destinationCountryCode`, `destinationNamedPlace`, `requiredDeliveryDate`, `preferredCurrency`, `preferredIncoterm`, `preferredIncotermPlace`, `requestedCertifications[]`, `invitedSupplierIds[]`, `submissionDeadline`, `additionalRequirements`, `publishImmediately`)
  - Response `201`: `RfqRecord` (`status: "draft" | "published"`)
- **`GET /rfqs/{id}`**
  - Response `200`: `RfqRecord`
- **`POST /rfqs/{id}/publish`**
  - Transitions `draft -> published`.
  - Response `200`: `RfqRecord`

## 2. Supplier Quotations & Revisions (`Member 3`)

- **`GET /rfqs/{id}/quotes`**
  - Buyer sees all submitted/revised quotations for their RFQ; Supplier sees only their own organization's quotation(s).
  - Response `200`: `QuotationRecord[]`
- **`POST /rfqs/{id}/quotes`**
  - Request: `SubmitQuotationInput` (`quantity`, `unit`, `unitPrice` decimal string, `currency`, `incoterm`, `namedPlace`, `freightIncluded`, `freightCharge`, `insuranceIncluded`, `insuranceCharge`, `otherCharges`, `productionLeadDays`, `estimatedDeliveryDays`, `paymentTerms`, `validityDate`, `commercialNotes`, `saveAsDraft?`)
  - Preserves revision history on resubmission (`revision` increments, `status` -> `"revised"`).
  - Response `201` / `200`: `QuotationRecord`

## 3. Landed-Cost Comparison (`Member 3`)

- **`GET /rfqs/{id}/quotes/compare`**
  - Buyer-only deterministic comparison computed by Member 3's Decimal calculation engine.
  - Response `200`: `QuoteComparisonRow[]`
    - Missing charges are `null` (never coerced to `"0"`), with `isProvisional: true` and `missingCostReasons[]`.
    - `isLowestComparable: true` is set only by the backend when non-provisional comparable quotes exist.

## 4. Negotiation Messages (`Member 3` + future `Member 2` AI slot)

- **`GET /rfqs/{id}/quotes/{quotationId}/messages`**
  - Response `200`: `NegotiationMessage[]`
- **`POST /rfqs/{id}/quotes/{quotationId}/messages`**
  - Request: `CreateNegotiationMessageInput` (`quotationId`, `messageType: "message" | "counteroffer"`, `body`, `proposedUnitPrice?`, `proposedLeadDays?`, `proposedIncoterm?`)
  - Response `201`: `NegotiationMessage`

## 5. Quote Acceptance & Order Handoff (`Member 3`)

- **`POST /quotes/{quotationId}/accept`**
  - Request: `{ "rfq_id": "uuid" }` (idempotent; validates quote freshness, status, and buyer authorization).
  - Response `200`: `QuoteAcceptanceResult` (`orderReference`, `rfqId`, `quotationId`, `acceptedRevision`, `acceptedAtIso`, `status: "created"`, `provenance`)
