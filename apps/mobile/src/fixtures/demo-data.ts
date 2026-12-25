import type {
  MobileAgentRun,
  MobileHomeSummary,
  MobileOrder,
  MobilePartner,
  MobileProduct,
  MobileSecondaryData,
  MobileShipment,
  UserSession,
} from "@/src/types/platform";

export interface MockPersona {
  id: string;
  label: string;
  description: string;
  session: UserSession;
}

export const MOCK_PERSONAS: MockPersona[] = [
  {
    id: "buyer-aisha",
    label: "Aisha Salim — Importer / Buyer",
    description: "NBK Trading Co. Ltd. (Demo verified buyer)",
    session: {
      user: {
        id: "mock-user-buyer-01",
        name: "Aisha Salim",
        email: "aisha.salim@nbktrading.example",
        initials: "AS",
      },
      activeOrganization: {
        id: "mock-org-nbk-trading",
        name: "NBK Trading Co. Ltd.",
        role: "buyer",
        verificationStatus: "verified",
        countryCode: "AE",
      },
      organizations: [
        {
          id: "mock-org-nbk-trading",
          name: "NBK Trading Co. Ltd.",
          role: "buyer",
          verificationStatus: "verified",
          countryCode: "AE",
        },
        {
          id: "mock-org-nbk-eu",
          name: "NBK Europe GmbH",
          role: "buyer",
          verificationStatus: "pending_review",
          countryCode: "DE",
        },
      ],
      isMockSession: true,
    },
  },
  {
    id: "supplier-rajesh",
    label: "Rajesh Nair — Exporter / Supplier",
    description: "Deccan Textiles Pvt. Ltd. (Demo verified exporter)",
    session: {
      user: {
        id: "mock-user-supplier-01",
        name: "Rajesh Nair",
        email: "rajesh.nair@deccantextiles.example",
        initials: "RN",
      },
      activeOrganization: {
        id: "mock-org-deccan-textiles",
        name: "Deccan Textiles Pvt. Ltd.",
        role: "supplier",
        verificationStatus: "verified",
        countryCode: "IN",
      },
      organizations: [
        {
          id: "mock-org-deccan-textiles",
          name: "Deccan Textiles Pvt. Ltd.",
          role: "supplier",
          verificationStatus: "verified",
          countryCode: "IN",
        },
      ],
      isMockSession: true,
    },
  },
  {
    id: "admin-vikram",
    label: "Vikram Mehta — Platform Admin",
    description: "NBK Platform Operations (Admin demo)",
    session: {
      user: {
        id: "mock-user-admin-01",
        name: "Vikram Mehta",
        email: "vikram.mehta@nbkglobaltrade.example",
        initials: "VM",
      },
      activeOrganization: {
        id: "mock-org-nbk-ops",
        name: "NBK Platform Operations",
        role: "admin",
        verificationStatus: "verified",
        countryCode: "IN",
      },
      organizations: [
        {
          id: "mock-org-nbk-ops",
          name: "NBK Platform Operations",
          role: "admin",
          verificationStatus: "verified",
          countryCode: "IN",
        },
      ],
      isMockSession: true,
    },
  },
];

export const DEMO_HOME_SUMMARY: MobileHomeSummary = {
  activeOrdersCount: 1,
  openRfqsCount: 2,
  shipmentsCount: 1,
  pendingApprovalsCount: 2,
  priorityTasks: [
    {
      id: "pt-1",
      title: "Review packing list (v1)",
      subtitle: "ORD-2026-001 • Compliance",
      route: "/secondary/compliance",
    },
    {
      id: "pt-2",
      title: "Review trade risk draft (AGT-DEMO-001)",
      subtitle: "ORD-2026-001 • Awaiting review",
      route: "/ai/agt-demo-001",
    },
  ],
  recentOrder: {
    id: "ord-2026-001",
    reference: "ORD-2026-001",
    routeLabel: "India → Germany",
    amountFormatted: "USD 24,000.00",
    statusLabel: "In production",
  },
  provenance: "DEMO DATA",
};

export const DEMO_PRODUCTS: MobileProduct[] = [
  {
    id: "prod-cotton-tshirt-180gsm",
    sku: "DT-TSH-6109-180",
    name: "Combed Cotton Crew-Neck T-Shirts (180 GSM)",
    category: "Apparel & Textiles",
    supplierId: "mock-org-deccan-textiles",
    supplierName: "Deccan Textiles Pvt. Ltd.",
    countryCode: "IN",
    moq: 2500,
    moqUnit: "pcs",
    indicativeUnitPrice: "2.40",
    currency: "USD",
    status: "active",
    description:
      "Export-grade 100% combed ring-spun cotton crew-neck T-shirts manufactured in Tiruppur for EU and MENA programs.",
    specifications: [
      { label: "Fabric weight", value: "180 GSM single jersey" },
      { label: "Composition", value: "100% combed cotton" },
      { label: "Lead time", value: "28 days FOB Tuticorin" },
    ],
    certificates: ["OEKO-TEX Standard 100 (Demo)", "ISO 9001:2015 (Demo)"],
    hsCodeCandidate: "6109.10",
    hsCodeSource: "Curated HS reference (Sample)",
    provenance: "DEMO DATA",
  },
  {
    id: "prod-industrial-gate-valve",
    sku: "GIS-VLV-8481-DN100",
    name: "Forged Carbon Steel Gate Valve DN100 PN40",
    category: "Industrial Equipment",
    supplierId: "mock-org-gulf-industrial",
    supplierName: "Gulf Industrial Supplies FZCO (Sample)",
    countryCode: "AE",
    moq: 20,
    moqUnit: "units",
    indicativeUnitPrice: "340.00",
    currency: "USD",
    status: "active",
    description:
      "API 600 flanged gate valve suitable for industrial process pipelines and water infrastructure.",
    specifications: [
      { label: "Nominal size", value: "DN100 (4 inch)" },
      { label: "Pressure", value: "PN40 / Class 300" },
    ],
    certificates: ["API 600 (Demo)"],
    hsCodeCandidate: "8481.80",
    hsCodeSource: "Curated HS reference (Sample)",
    provenance: "DEMO DATA",
  },
  {
    id: "prod-organic-fleece-hoodie",
    sku: "DT-HOD-6110-320",
    name: "Brushed Fleece Pullover Hoodie (320 GSM)",
    category: "Apparel & Textiles",
    supplierId: "mock-org-deccan-textiles",
    supplierName: "Deccan Textiles Pvt. Ltd.",
    countryCode: "IN",
    moq: 1500,
    moqUnit: "pcs",
    indicativeUnitPrice: "6.90",
    currency: "USD",
    status: "draft",
    description: "Supplier draft listing (hidden from unrelated buyers).",
    specifications: [{ label: "Weight", value: "320 GSM" }],
    certificates: [],
    hsCodeCandidate: null,
    hsCodeSource: null,
    provenance: "DEMO DATA",
  },
];

export const DEMO_PARTNERS: MobilePartner[] = [
  {
    id: "mock-org-deccan-textiles",
    partnerType: "supplier",
    companyName: "Deccan Textiles Pvt. Ltd.",
    countryCode: "IN",
    location: "Tiruppur, India",
    businessType: "Manufacturer",
    categories: ["Apparel & Textiles"],
    summary: "MOQ 1,500–2,500 pcs • 28–35 days FOB",
    suitabilityScore: 88,
    evidenceNote: "Demo IEC & quality certificates on file",
    provenance: "DEMO DATA",
  },
  {
    id: "mock-org-nbk-eu",
    partnerType: "buyer",
    companyName: "NBK Europe GmbH",
    countryCode: "DE",
    location: "Hamburg, Germany",
    businessType: "Importer",
    categories: ["Apparel & Textiles"],
    summary: "Active Q1 2027 apparel sourcing intent (Sample)",
    suitabilityScore: 84,
    evidenceNote: "Active intent logged; EORI pending review",
    provenance: "DEMO DATA",
  },
];

export const DEMO_ORDERS: MobileOrder[] = [
  {
    id: "ord-2026-001",
    reference: "ORD-2026-001",
    productName: "Combed Cotton Crew-Neck T-Shirts (180 GSM)",
    buyerOrgId: "mock-org-nbk-trading",
    buyerOrgName: "NBK Trading Co. Ltd.",
    supplierOrgId: "mock-org-deccan-textiles",
    supplierOrgName: "Deccan Textiles Pvt. Ltd.",
    routeLabel: "India (IN) → Hamburg (DE)",
    quantity: 10000,
    unit: "pcs",
    agreedTotalFormatted: "USD 24,000.00",
    incoterm: "CIF",
    namedPlace: "Hamburg",
    paymentTerms: "30% confirmation / 50% shipment / 20% delivery",
    status: "In production",
    acceptedQuoteRef: "Quote Rev #2 (Snapshot locked)",
    shipmentId: "shp-2026-001",
    documentsCount: 6,
    timeline: [
      {
        id: "tl-1",
        label: "Order confirmed",
        timestampLabel: "2026-12-20",
        detail: "Accepted Quote Rev #2 snapshot locked.",
        state: "completed",
      },
      {
        id: "tl-2",
        label: "In production",
        timestampLabel: "2026-12-22",
        detail: "Manufacturing in progress at Tiruppur mill.",
        state: "active",
      },
      {
        id: "tl-3",
        label: "Ready for shipment",
        timestampLabel: "Pending",
        detail: "Requires accepted Commercial Invoice & Packing List.",
        state: "pending",
      },
      {
        id: "tl-4",
        label: "Shipped",
        timestampLabel: "Pending",
        detail: "Carrier dispatch & Bill of Lading issuance.",
        state: "pending",
      },
      {
        id: "tl-5",
        label: "Delivered",
        timestampLabel: "Est. 2027-02-28",
        detail: "Arrival and delivery confirmation at Hamburg.",
        state: "pending",
      },
    ],
    provenance: "DEMO DATA",
  },
];

export const DEMO_SHIPMENTS: MobileShipment[] = [
  {
    id: "shp-2026-001",
    reference: "SHP-2026-001",
    orderId: "ord-2026-001",
    orderReference: "ORD-2026-001",
    origin: "Tuticorin / Chennai (IN)",
    destination: "Hamburg (DE)",
    carrierName: "Simulated Sea Line",
    statusLabel: "Booked (Simulated)",
    estimatedArrival: "2027-02-20",
    hasException: false,
    exceptionDetail: null,
    events: [
      {
        id: "ev-1",
        title: "Booking confirmed (Simulated)",
        location: "Tuticorin (IN)",
        timestampLabel: "2026-12-22 14:00",
        source: "Simulated Carrier",
        isActual: false,
      },
      {
        id: "ev-2",
        title: "Shipment record initialized",
        location: "TradeSphere",
        timestampLabel: "2026-12-20 09:16",
        source: "TradeSphere",
        isActual: true,
      },
    ],
    provenance: "SIMULATED",
  },
];

export const DEMO_AGENT_RUNS: MobileAgentRun[] = [
  {
    id: "agt-demo-001",
    reference: "AGT-DEMO-001",
    workflowLabel: "Trade risk assessment",
    contextLabel: "ORD-2026-001 • India → Germany",
    status: "awaiting_approval",
    steps: [
      {
        id: "s1",
        label: "Order context loaded",
        detail: "ORD-2026-001 (10,000 pcs, CIF Hamburg, USD 24,000.00)",
        status: "completed",
      },
      {
        id: "s2",
        label: "Document checklist retrieved",
        detail: "Commercial Invoice accepted; Packing List submitted",
        status: "completed",
      },
      {
        id: "s3",
        label: "Screening evidence reviewed",
        detail: "Export/import restriction check is not_checked",
        status: "completed",
      },
      {
        id: "s4",
        label: "Human review requested",
        detail: "Awaiting reviewer decision on draft note",
        status: "waiting",
      },
    ],
    evidenceSummary: [
      "CI-ORD-2026-001-v1-sample.pdf (Accepted)",
      "PL-ORD-2026-001-v1-sample.pdf (Submitted)",
      "Bill of Lading (B/L) — Missing",
    ],
    limitations: [
      "Recorded demo only — no live LLM connected.",
      "Human approval of a draft does not grant customs clearance or release funds.",
    ],
    approvalDecision: "pending",
    draftNote:
      "Hold final shipment clearance and Milestone 2 release until Bill of Lading is accepted and HS 6109.10 is confirmed.",
    provenance: "RECORDED DEMO",
  },
  {
    id: "agt-demo-002",
    reference: "AGT-DEMO-002",
    workflowLabel: "Market opportunity research",
    contextLabel: "Cotton T-shirts (HS 6109) • IN → DE",
    status: "completed",
    steps: [
      {
        id: "m1",
        label: "Research parameters validated",
        detail: "HS 6109 exports from IN to DE",
        status: "completed",
      },
      {
        id: "m2",
        label: "Simulated market dataset queried",
        detail: "Ranked top 5 markets from sample fixture",
        status: "completed",
      },
    ],
    evidenceSummary: [
      "TradeSphere Simulated Market Intelligence Fixture (2020–2024)",
    ],
    limitations: ["Recorded demo run using simulated market figures."],
    provenance: "RECORDED DEMO",
  },
];

export const DEMO_SECONDARY_DATA: MobileSecondaryData = {
  rfqs: [
    {
      id: "rfq-2026-001",
      reference: "RFQ-2026-001",
      productName: "Combed Cotton Crew-Neck T-Shirts (180 GSM)",
      quantityLabel: "10,000 pcs • CIF Hamburg",
      status: "Published",
      quoteCount: 1,
    },
    {
      id: "rfq-2026-002",
      reference: "RFQ-2026-002",
      productName: "Forged Carbon Steel Gate Valve DN100 PN40",
      quantityLabel: "40 units • EXW Jebel Ali",
      status: "Draft",
      quoteCount: 0,
    },
  ],
  marketMarkets: [
    {
      rank: 1,
      country: "United States (US)",
      valueFormatted: "$9.82B",
      growth: "+6.4%",
      tariff: "16.5% (Sim)",
    },
    {
      rank: 2,
      country: "Germany (DE)",
      valueFormatted: "$4.21B",
      growth: "+5.2%",
      tariff: "12.0% (Sim)",
    },
    {
      rank: 3,
      country: "United Kingdom (GB)",
      valueFormatted: "$2.76B",
      growth: "+5.9%",
      tariff: "12.0% (Sim)",
    },
  ],
  complianceDocs: [
    {
      id: "d1",
      documentType: "Commercial Invoice",
      version: 1,
      status: "Accepted",
    },
    {
      id: "d2",
      documentType: "Packing List",
      version: 1,
      status: "Submitted",
    },
    {
      id: "d3",
      documentType: "Certificate of Origin",
      version: 0,
      status: "Missing",
    },
    {
      id: "d4",
      documentType: "Bill of Lading (B/L)",
      version: 0,
      status: "Missing",
    },
  ],
  settlement: {
    orderRef: "ORD-2026-001",
    agreedFormatted: "USD 24,000.00",
    fundedFormatted: "USD 24,000.00",
    releasedFormatted: "USD 7,200.00",
    remainingFormatted: "USD 16,800.00",
    milestones: [
      {
        sequence: 1,
        title: "Order confirmation (30%)",
        amountFormatted: "USD 7,200.00",
        status: "Released (simulation)",
      },
      {
        sequence: 2,
        title: "Shipment evidence (50%)",
        amountFormatted: "USD 12,000.00",
        status: "Blocked: Missing B/L",
      },
      {
        sequence: 3,
        title: "Delivery evidence (20%)",
        amountFormatted: "USD 4,800.00",
        status: "Pending Milestone 2",
      },
    ],
  },
};
