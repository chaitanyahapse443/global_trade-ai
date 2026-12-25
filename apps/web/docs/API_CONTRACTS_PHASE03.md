# TradeSphere Frontend — Phase 03 API Contract Requirements

This document defines the expected request and response schemas consumed by `apps/web` for Global Discovery and Market Intelligence when `NEXT_PUBLIC_API_MODE=api`. Shared contracts in `packages/contracts/` remain owned by Member 1 and have not been modified.

Base URL: `${NEXT_PUBLIC_API_BASE_URL}` (default `http://localhost:3001/api/v1`).

## 1. Supplier & Buyer Search (`Member 1 / Member 2`)

- **`GET /partners/suppliers?q=&category=&country=&sort=`**
  - `sort`: `"rank" | "name" | "country"`
  - Response `200`: `DiscoveryPartnerSummary[]`
    - Core fields: `id`, `partnerType` (`"supplier"`), `companyName`, `countryCode`, `countryName`, `location`, `businessType`, `categories[]`, `verificationStatus`, `verificationEvidenceSummary`, `certificates[]`, `provenance`, `freshnessIso`
    - Supplier fields: `capabilities[]`, `moqSummary`, `leadTimeSummary`
    - Optional recommendation: `recommendation?: RecommendationResult`

- **`GET /partners/buyers?q=&category=&country=&sort=`**
  - Response `200`: `DiscoveryPartnerSummary[]` (`partnerType: "buyer"`)
    - Buyer fields: `purchasingInterests[]`, `purchasingRequirements`, `opportunitySummary`, `hasActiveIntentEvidence` (must be `true` when active buyer intent is evidenced)
    - Optional recommendation: `recommendation?: RecommendationResult`

## 2. Company Detail Profile (`Member 1 / Member 2`)

- **`GET /partners/{id}`**
  - Response `200`: `CompanyDetailProfile`
    - Fields: `id`, `partnerType`, `companyName`, `countryCode`, `countryName`, `location`, `businessType`, `overview`, `capabilitiesOrRequirements[]`, `categories[]`, `products: ProductItem[]`, `verificationStatus`, `verificationEvidence[]`, `certificates[]`, `riskIndicators: RiskIndicator[]`, `sources: EvidenceReference[]`, `provenance`, `freshnessIso`, `recommendation?: RecommendationResult`

## 3. Partner Recommendations & Evidence (`Member 2`)

- **`RecommendationResult`**:
  - `candidateCompanyId`, `matchScore` (commercial suitability 0–100, not trustworthiness), `rank`, `positiveFactors[]`, `missingInformation[]`, `eligibilityConstraints[]`, `riskIndicators: RiskIndicator[]`, `evidenceReferences: EvidenceReference[]`, `provenance`, `isIllustrative`
- **`EvidenceReference`**:
  - `sourceId`, `sourceName`, `sourceUrl?`, `retrievedAtIso`, `mode`

## 4. Market Intelligence (`Member 2` via `Member 1` Gateway)

- **`POST /market/research`**
  - Request: `MarketResearchQuery`
    - `{ "productOrCategory": "string", "hsCodeCandidate": "string?", "originCountryCode": "ISO2", "destinationCountryCode": "ISO2?", "tradeDirection": "export" | "import", "reportingPeriod": "string" }`
  - Response `200`: `MarketIntelligenceReport`
    - Fields: `query`, `classificationSummary`, `primaryMarketName`, `comparisonMarketName?`, `rankedMarkets: RankedMarketRow[]`, `trendSeries: MarketTrendSeriesPoint[]`, `marketAccessNotes[]`, `sourceProvider`, `sourceUrl`, `reportingPeriod`, `retrievedAtIso`, `dataMode`, `limitations[]`, `missingDataIndicators[]`
