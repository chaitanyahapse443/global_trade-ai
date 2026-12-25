export type DataMode = "mock" | "api";

export type DataProvenance =
  | "LIVE SOURCE"
  | "DEMO DATA"
  | "SIMULATED"
  | "SANDBOX"
  | "RECORDED DEMO";

export type UserRole = "buyer" | "supplier" | "admin";

export interface OrganizationSummary {
  id: string;
  name: string;
  role: UserRole;
  verificationStatus: "verified" | "pending_review" | "unverified";
  countryCode: string;
}

export interface UserSession {
  user: {
    id: string;
    name: string;
    email: string;
    initials: string;
  };
  activeOrganization: OrganizationSummary;
  organizations: OrganizationSummary[];
  accessToken?: string;
  isMockSession: boolean;
}

export interface MobileHomeSummary {
  activeOrdersCount: number | null;
  openRfqsCount: number | null;
  shipmentsCount: number | null;
  pendingApprovalsCount: number | null;
  priorityTasks: {
    id: string;
    title: string;
    subtitle: string;
    route: string;
  }[];
  recentOrder: {
    id: string;
    reference: string;
    routeLabel: string;
    amountFormatted: string;
    statusLabel: string;
  } | null;
  provenance: DataProvenance;
}

export interface MobileProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplierId: string;
  supplierName: string;
  countryCode: string;
  moq: number;
  moqUnit: string;
  indicativeUnitPrice: string;
  currency: string;
  status: "active" | "draft" | "paused";
  description: string;
  specifications: { label: string; value: string }[];
  certificates: string[];
  hsCodeCandidate: string | null;
  hsCodeSource: string | null;
  provenance: DataProvenance;
}

export interface MobilePartner {
  id: string;
  partnerType: "supplier" | "buyer";
  companyName: string;
  countryCode: string;
  location: string;
  businessType: string;
  categories: string[];
  summary: string;
  suitabilityScore?: number;
  evidenceNote: string;
  provenance: DataProvenance;
}

export interface MobileOrder {
  id: string;
  reference: string;
  productName: string;
  buyerOrgId: string;
  buyerOrgName: string;
  supplierOrgId: string;
  supplierOrgName: string;
  routeLabel: string;
  quantity: number;
  unit: string;
  agreedTotalFormatted: string;
  incoterm: string;
  namedPlace: string;
  paymentTerms: string;
  status: string;
  acceptedQuoteRef: string;
  shipmentId: string;
  timeline: {
    id: string;
    label: string;
    timestampLabel: string;
    detail: string;
    state: "completed" | "active" | "pending";
  }[];
  documentsCount: number;
  provenance: DataProvenance;
}

export interface MobileShipment {
  id: string;
  reference: string;
  orderId: string;
  orderReference: string;
  origin: string;
  destination: string;
  carrierName: string | null;
  statusLabel: string;
  estimatedArrival: string;
  hasException: boolean;
  exceptionDetail: string | null;
  events: {
    id: string;
    title: string;
    location: string;
    timestampLabel: string;
    source: string;
    isActual: boolean;
  }[];
  provenance: DataProvenance;
}

export interface MobileAgentRun {
  id: string;
  reference: string;
  workflowLabel: string;
  contextLabel: string;
  status:
    | "queued"
    | "running"
    | "awaiting_approval"
    | "completed"
    | "failed"
    | "cancelled";
  steps: {
    id: string;
    label: string;
    detail: string;
    status: "completed" | "waiting" | "failed";
  }[];
  evidenceSummary: string[];
  limitations: string[];
  approvalDecision?: "pending" | "approved" | "rejected" | "changes_requested";
  draftNote?: string;
  provenance: DataProvenance;
}

export interface MobileSecondaryData {
  rfqs: {
    id: string;
    reference: string;
    productName: string;
    quantityLabel: string;
    status: string;
    quoteCount: number;
  }[];
  marketMarkets: {
    rank: number;
    country: string;
    valueFormatted: string;
    growth: string;
    tariff: string;
  }[];
  complianceDocs: {
    id: string;
    documentType: string;
    version: number;
    status: string;
  }[];
  settlement: {
    orderRef: string;
    agreedFormatted: string;
    fundedFormatted: string;
    releasedFormatted: string;
    remainingFormatted: string;
    milestones: {
      sequence: number;
      title: string;
      amountFormatted: string;
      status: string;
    }[];
  };
}
