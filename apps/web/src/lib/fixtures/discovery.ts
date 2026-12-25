import type {
  CompanyDetailProfile,
  DiscoveryPartnerSummary,
} from "@/lib/types/platform";

/**
 * Centralized Phase 03 synthetic partner discovery & illustrative recommendation fixtures.
 * All entities are explicitly synthetic; real GLEIF entities are never assigned fictional trades.
 */
export const SUPPLIER_FIXTURES: DiscoveryPartnerSummary[] = [
  {
    id: "mock-org-deccan-textiles",
    partnerType: "supplier",
    companyName: "Deccan Textiles Pvt. Ltd.",
    countryCode: "IN",
    countryName: "India",
    location: "Tiruppur, Tamil Nadu",
    businessType: "Manufacturer",
    categories: ["Apparel & Textiles"],
    capabilities: [
      "Ring-spun combed cotton knitting",
      "Reactive dyeing & pre-shrunk finishing",
      "Private-label cut & sew (EU/MENA export)",
    ],
    moqSummary: "1,500 – 2,500 pcs",
    leadTimeSummary: "28–35 days FOB Tuticorin / Chennai",
    verificationStatus: "verified",
    verificationEvidenceSummary:
      "Demo IEC & mill quality certificates recorded (Sample)",
    certificates: ["OEKO-TEX Standard 100 (Demo)", "ISO 9001:2015 (Demo)"],
    provenance: "DEMO DATA",
    freshnessIso: "2026-12-22T10:15:00Z",
    recommendation: {
      candidateCompanyId: "mock-org-deccan-textiles",
      matchScore: 88,
      rank: 1,
      positiveFactors: [
        "Product category & 180 GSM combed cotton match",
        "Export-ready MOQ and 28-day lead time alignment",
        "Demo compliance & quality certificates on file",
      ],
      missingInformation: ["2026 audited capacity utilization report"],
      eligibilityConstraints: ["Minimum 2,500 pcs per colorway"],
      riskIndicators: [
        {
          level: "low",
          label: "Sanctions screening (Demo)",
          detail: "No matches in synthetic screening fixture.",
        },
      ],
      evidenceReferences: [
        {
          sourceId: "src-demo-cat-01",
          sourceName: "TradeSphere Synthetic Supplier Registry",
          retrievedAtIso: "2026-12-22T10:15:00Z",
          mode: "DEMO DATA",
        },
      ],
      provenance: "DEMO DATA",
      isIllustrative: true,
    },
  },
  {
    id: "mock-org-gulf-industrial",
    partnerType: "supplier",
    companyName: "Gulf Industrial Supplies FZCO (Sample)",
    countryCode: "AE",
    countryName: "United Arab Emirates",
    location: "Jebel Ali Free Zone, Dubai",
    businessType: "Exporter",
    categories: ["Industrial Equipment"],
    capabilities: [
      "API 600 forged & cast steel valves",
      "Hydrostatic & pneumatic pressure testing",
      "ISPM-15 export crating",
    ],
    moqSummary: "20 units",
    leadTimeSummary: "21 days EXW Jebel Ali",
    verificationStatus: "verified",
    verificationEvidenceSummary:
      "Demo JAFZA license & EN 10204 3.1 MTC sample",
    certificates: ["API 600 (Demo)", "EN 10204 3.1 MTC (Demo)"],
    provenance: "DEMO DATA",
    freshnessIso: "2026-12-21T14:00:00Z",
    recommendation: {
      candidateCompanyId: "mock-org-gulf-industrial",
      matchScore: 81,
      rank: 2,
      positiveFactors: [
        "Regional hub proximity for MENA & EU re-export",
        "Pressure-tested industrial valve catalog",
      ],
      missingInformation: ["Third-party inspection slot availability"],
      eligibilityConstraints: ["EXW Jebel Ali terms only for orders < 50 units"],
      riskIndicators: [
        {
          level: "moderate",
          label: "Lead-time sensitivity",
          detail: "Port congestion may add 2–4 days on regional feeder routes.",
        },
      ],
      evidenceReferences: [
        {
          sourceId: "src-demo-cat-02",
          sourceName: "TradeSphere Synthetic Supplier Registry",
          retrievedAtIso: "2026-12-21T14:00:00Z",
          mode: "DEMO DATA",
        },
      ],
      provenance: "DEMO DATA",
      isIllustrative: true,
    },
  },
  {
    id: "mock-org-med-metals",
    partnerType: "supplier",
    companyName: "Mediterranean Metals S.p.A. (Sample)",
    countryCode: "IT",
    countryName: "Italy",
    location: "Brescia, Lombardy",
    businessType: "Manufacturer",
    categories: ["Metals & Hardware"],
    capabilities: [
      "Cold-forged AISI 316 marine fasteners",
      "DIN / ISO dimensional QA inspection",
    ],
    moqSummary: "1,000 sets",
    leadTimeSummary: "18 days FCA Brescia",
    verificationStatus: "pending_review",
    verificationEvidenceSummary: "Commercial extract pending review (Demo)",
    certificates: [],
    provenance: "DEMO DATA",
    freshnessIso: "2026-12-20T09:30:00Z",
    recommendation: {
      candidateCompanyId: "mock-org-med-metals",
      matchScore: 67,
      rank: 3,
      positiveFactors: ["EU origin avoids intra-EU customs duties"],
      missingInformation: [
        "ISO 9001 certificate not uploaded",
        "HS classification confirmation pending",
      ],
      eligibilityConstraints: ["Requires KYB verification before order release"],
      riskIndicators: [
        {
          level: "review_required",
          label: "Verification incomplete",
          detail: "Missing quality certificates and pending KYB review.",
        },
      ],
      evidenceReferences: [
        {
          sourceId: "src-demo-cat-03",
          sourceName: "TradeSphere Synthetic Supplier Registry",
          retrievedAtIso: "2026-12-20T09:30:00Z",
          mode: "DEMO DATA",
        },
      ],
      provenance: "DEMO DATA",
      isIllustrative: true,
    },
  },
];

export const BUYER_FIXTURES: DiscoveryPartnerSummary[] = [
  {
    id: "mock-org-nbk-eu",
    partnerType: "buyer",
    companyName: "NBK Europe GmbH",
    countryCode: "DE",
    countryName: "Germany",
    location: "Hamburg",
    businessType: "Importer",
    categories: ["Apparel & Textiles"],
    purchasingInterests: [
      "Combed cotton T-shirts (HS 6109)",
      "Organic brushed fleece hoodies",
    ],
    purchasingRequirements:
      "10,000 pcs quarterly volume • FOB Mumbai/Tuticorin or CIF Hamburg • OEKO-TEX required",
    opportunitySummary:
      "Active Q1 2027 EU apparel replenishment inquiry (Sample intent evidence)",
    hasActiveIntentEvidence: true,
    verificationStatus: "pending_review",
    verificationEvidenceSummary:
      "Commercial register extract submitted; EORI confirmation pending (Demo)",
    certificates: [],
    provenance: "DEMO DATA",
    freshnessIso: "2026-12-22T12:00:00Z",
    recommendation: {
      candidateCompanyId: "mock-org-nbk-eu",
      matchScore: 84,
      rank: 1,
      positiveFactors: [
        "Verified active purchasing intent for HS 6109 cotton apparel",
        "10,000-unit volume matches Tier-1 exporter MOQ",
      ],
      missingInformation: ["Final EORI confirmation document"],
      eligibilityConstraints: ["Mandatory OEKO-TEX compliance evidence"],
      riskIndicators: [
        {
          level: "moderate",
          label: "KYB pending",
          detail: "EORI confirmation required prior to milestone escrow setup.",
        },
      ],
      evidenceReferences: [
        {
          sourceId: "src-demo-intent-01",
          sourceName: "Sample Buyer Intent & RFQ Readiness Log",
          retrievedAtIso: "2026-12-22T12:00:00Z",
          mode: "DEMO DATA",
        },
      ],
      provenance: "DEMO DATA",
      isIllustrative: true,
    },
  },
  {
    id: "mock-org-nbk-trading",
    partnerType: "buyer",
    companyName: "NBK Trading Co. Ltd.",
    countryCode: "AE",
    countryName: "United Arab Emirates",
    location: "Jebel Ali, Dubai",
    businessType: "Importer",
    categories: ["Apparel & Textiles", "Industrial Equipment"],
    purchasingInterests: [
      "Private-label cotton knitwear",
      "Process pipeline gate valves (DN100)",
    ],
    purchasingRequirements:
      "Multi-corridor procurement • Milestone-based settlement • Pre-shipment inspection",
    opportunitySummary:
      "Active multi-category sourcing desk (Sample intent evidence)",
    hasActiveIntentEvidence: true,
    verificationStatus: "verified",
    verificationEvidenceSummary:
      "Demo JAFZA license & authorized signatory mandate on file",
    certificates: [],
    provenance: "DEMO DATA",
    freshnessIso: "2026-12-22T09:00:00Z",
    recommendation: {
      candidateCompanyId: "mock-org-nbk-trading",
      matchScore: 79,
      rank: 2,
      positiveFactors: [
        "Demo-verified multi-organization buyer",
        "Active procurement across textiles and industrial hardware",
      ],
      missingInformation: ["Target Q1 delivery schedule for valves"],
      eligibilityConstraints: ["Requires pre-shipment inspection evidence"],
      riskIndicators: [
        {
          level: "low",
          label: "Entity status (Demo)",
          detail: "No adverse flags in synthetic screening fixture.",
        },
      ],
      evidenceReferences: [
        {
          sourceId: "src-demo-intent-02",
          sourceName: "Sample Buyer Intent & RFQ Readiness Log",
          retrievedAtIso: "2026-12-22T09:00:00Z",
          mode: "DEMO DATA",
        },
      ],
      provenance: "DEMO DATA",
      isIllustrative: true,
    },
  },
];

export const COMPANY_DETAIL_OVERRIDES: Record<
  string,
  Pick<CompanyDetailProfile, "overview" | "verificationEvidence">
> = {
  "mock-org-deccan-textiles": {
    overview:
      "Synthetic export-oriented knitwear manufacturer based in Tiruppur, India, specializing in combed cotton T-shirts and fleece apparel for European and MENA buyers.",
    verificationEvidence: [
      "Demo Importer-Exporter Code (IEC) placeholder recorded",
      "Demo OEKO-TEX Standard 100 & ISO 9001 certificates attached",
    ],
  },
  "mock-org-gulf-industrial": {
    overview:
      "Synthetic industrial flow-control supplier operating out of Jebel Ali Free Zone, supplying API-rated carbon steel valves for regional energy and water projects.",
    verificationEvidence: [
      "Demo JAFZA commercial registration recorded",
      "Sample EN 10204 3.1 mill test certificate template available",
    ],
  },
  "mock-org-med-metals": {
    overview:
      "Synthetic precision fastener manufacturer in Lombardy, Italy, producing AISI 316 stainless steel bolts and nuts for marine and industrial assemblies.",
    verificationEvidence: [
      "Commercial register extract submitted (Demo pending review)",
    ],
  },
  "mock-org-nbk-eu": {
    overview:
      "Synthetic European apparel importer in Hamburg sourcing sustainable cotton knitwear from South Asian manufacturers with documented compliance.",
    verificationEvidence: [
      "Commercial register extract submitted (Demo)",
      "Active Q1 2027 sourcing intent logged in sample buyer registry",
    ],
  },
  "mock-org-nbk-trading": {
    overview:
      "Synthetic Dubai-based trading and procurement group importing apparel and industrial components across MENA and European corridors.",
    verificationEvidence: [
      "Demo JAFZA trade license and signatory mandate on file",
      "Active procurement intent logged in sample buyer registry",
    ],
  },
};
