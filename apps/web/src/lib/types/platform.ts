export type DataMode = "mock" | "api";

export type DataProvenance =
  | "LIVE SOURCE"
  | "HISTORICAL"
  | "SIMULATED"
  | "SANDBOX"
  | "AI ESTIMATE"
  | "DEMO DATA"
  | "RECORDED DEMO";

export type UserRole = "buyer" | "supplier" | "admin";

export type VerificationStatus = "verified" | "pending_review" | "unverified";

export interface OrganizationSummary {
  id: string;
  name: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  countryCode: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  initials: string;
}

export interface UserSession {
  user: UserProfile;
  activeOrganization: OrganizationSummary;
  organizations: OrganizationSummary[];
  /** Present only when authenticated against Member 1's API gateway. */
  accessToken?: string;
  /** Explicitly marks whether this session is a dev-only mock session. */
  isMockSession: boolean;
}

/** Standard error envelope defined in Handbook Section 8. */
export interface ApiErrorPayload {
  code: string;
  message: string;
  request_id?: string;
  field_errors?: Record<string, string[]>;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  unread: boolean;
  category: "order" | "rfq" | "compliance" | "system";
}

export interface OverviewKpi {
  id: "active_orders" | "open_rfqs" | "trade_value" | "shipment_exceptions";
  label: string;
  value: string;
  deltaLabel: string;
  deltaDirection: "up" | "down";
  deltaTone: "positive" | "warning" | "neutral";
  provenance: DataProvenance;
}

export interface TradeTrendPoint {
  dateLabel: string;
  currentPeriodUsd: number;
  priorPeriodUsd: number;
}

export interface PriorityQueueItem {
  id: string;
  title: string;
  reference: string;
  context: string;
  actionLabel: string;
  category: "exception" | "rfq" | "documentation" | "compliance" | "logistics";
  availableInPhase: boolean;
}

export type OrderStage =
  | "In production"
  | "Booked"
  | "In transit"
  | "Customs clearance"
  | "Delivered";

export interface RecentOrderItem {
  orderId: string;
  partner: string;
  amountFormatted: string;
  stage: OrderStage;
}

export interface ContextualAiInsight {
  title: string;
  summary: string;
  actionLabel: string;
  provenance: DataProvenance;
  availableInPhase: boolean;
}

export type BusinessType =
  | "Importer"
  | "Exporter"
  | "Manufacturer"
  | "Trading Company"
  | "Service Provider";

export interface RegistrationIdentifier {
  scheme: string;
  value: string;
  isDemoPlaceholder: boolean;
}

export interface VerificationDocumentSummary {
  id: string;
  name: string;
  category: string;
  status: "submitted_demo" | "required" | "not_uploaded";
  updatedAt?: string;
}

export interface OrganizationProfile extends OrganizationSummary {
  legalName: string;
  countryName: string;
  businessType: BusinessType;
  contactEmail: string;
  contactPhone: string;
  website: string;
  address: string;
  registrationIdentifiers: RegistrationIdentifier[];
  verificationDocuments: VerificationDocumentSummary[];
  provenance: DataProvenance;
}

export interface OrganizationUpdateInput {
  legalName: string;
  countryCode: string;
  countryName: string;
  businessType: BusinessType;
  contactEmail: string;
  contactPhone: string;
  website: string;
  address: string;
}

export type ProductStatus = "active" | "draft" | "paused";

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplierId: string;
  supplierName: string;
  countryCode: string;
  countryName: string;
  moq: number;
  moqUnit: string;
  indicativeUnitPrice: string;
  currency: string;
  status: ProductStatus;
  description: string;
  packaging: string;
  images: string[];
  specifications: ProductSpecification[];
  certificates: string[];
  /** Supplied only by an authorized classification source; null when unavailable. */
  hsCodeCandidate: string | null;
  hsCodeSource: string | null;
  provenance: DataProvenance;
  updatedAtIso: string;
}

export interface ProductInput {
  sku: string;
  name: string;
  category: string;
  moq: number;
  moqUnit: string;
  indicativeUnitPrice: string;
  currency: string;
  status: ProductStatus;
  description: string;
  packaging: string;
  specifications: ProductSpecification[];
  certificates: string[];
}

export type PartnerType = "supplier" | "buyer";

export type RiskLevel = "low" | "moderate" | "review_required" | "unavailable";

export interface EvidenceReference {
  sourceId: string;
  sourceName: string;
  sourceUrl?: string;
  retrievedAtIso: string;
  mode: DataProvenance;
}

export interface RiskIndicator {
  level: RiskLevel;
  label: string;
  detail: string;
}

export interface RecommendationResult {
  candidateCompanyId: string;
  matchScore: number;
  rank: number;
  positiveFactors: string[];
  missingInformation: string[];
  eligibilityConstraints: string[];
  riskIndicators: RiskIndicator[];
  evidenceReferences: EvidenceReference[];
  provenance: DataProvenance;
  isIllustrative: boolean;
}

export interface DiscoveryPartnerSummary {
  id: string;
  partnerType: PartnerType;
  companyName: string;
  countryCode: string;
  countryName: string;
  location: string;
  businessType: BusinessType;
  categories: string[];
  verificationStatus: VerificationStatus;
  verificationEvidenceSummary: string;
  certificates: string[];
  provenance: DataProvenance;
  freshnessIso: string;
  /** Supplier-specific fields */
  capabilities?: string[];
  moqSummary?: string;
  leadTimeSummary?: string;
  /** Buyer-specific fields */
  purchasingInterests?: string[];
  purchasingRequirements?: string;
  opportunitySummary?: string;
  hasActiveIntentEvidence?: boolean;
  /** Optional recommendation payload from Member 2 */
  recommendation?: RecommendationResult;
}

export interface CompanyDetailProfile {
  id: string;
  partnerType: PartnerType;
  companyName: string;
  countryCode: string;
  countryName: string;
  location: string;
  businessType: BusinessType;
  overview: string;
  capabilitiesOrRequirements: string[];
  categories: string[];
  products: ProductItem[];
  verificationStatus: VerificationStatus;
  verificationEvidence: string[];
  certificates: string[];
  riskIndicators: RiskIndicator[];
  sources: EvidenceReference[];
  provenance: DataProvenance;
  freshnessIso: string;
  recommendation?: RecommendationResult;
}

export type TradeDirection = "export" | "import";

export interface MarketResearchQuery {
  productOrCategory: string;
  hsCodeCandidate?: string;
  originCountryCode: string;
  destinationCountryCode?: string;
  tradeDirection: TradeDirection;
  reportingPeriod: string;
}

export interface RankedMarketRow {
  rank: number;
  countryCode: string;
  countryName: string;
  tradeValueUsd: number;
  currency: string;
  annualGrowthPct: number | null;
  fiveYearCagrPct: number | null;
  marketSharePct: number | null;
  hhiConcentration: number | null;
  indicativeTariffPct: number | null;
  opportunityBand: "High" | "Medium-High" | "Medium" | "Monitor";
  dataNotes?: string;
}

export interface MarketTrendSeriesPoint {
  periodLabel: string;
  primaryMarketUsd: number;
  comparisonMarketUsd?: number;
}

export interface MarketIntelligenceReport {
  query: MarketResearchQuery;
  classificationSummary: string;
  primaryMarketName: string;
  comparisonMarketName?: string;
  rankedMarkets: RankedMarketRow[];
  trendSeries: MarketTrendSeriesPoint[];
  marketAccessNotes: string[];
  sourceProvider: string;
  sourceUrl: string;
  reportingPeriod: string;
  retrievedAtIso: string;
  dataMode: DataProvenance;
  limitations: string[];
  missingDataIndicators: string[];
}

export type RfqStatus =
  | "draft"
  | "published"
  | "evaluating"
  | "closed"
  | "cancelled";

export type QuoteStatus =
  | "draft"
  | "submitted"
  | "revised"
  | "withdrawn"
  | "accepted"
  | "expired";

export interface RfqInvitedSupplier {
  supplierId: string;
  supplierName: string;
  countryCode: string;
  countryName: string;
  responded: boolean;
}

export interface RfqRecord {
  id: string;
  reference: string;
  buyerOrgId: string;
  buyerOrgName: string;
  productId?: string;
  productName: string;
  requirementDescription: string;
  quantity: number;
  unit: string;
  specificationsSummary: string;
  packagingRequirements: string;
  originCountryCode: string;
  destinationCountryCode: string;
  destinationNamedPlace: string;
  requiredDeliveryDate: string;
  preferredCurrency: string;
  preferredIncoterm: string;
  preferredIncotermPlace: string;
  requestedCertifications: string[];
  invitedSuppliers: RfqInvitedSupplier[];
  submissionDeadline: string;
  additionalRequirements: string;
  status: RfqStatus;
  quoteCount: number;
  acceptedQuoteId?: string;
  resultingOrderRef?: string;
  provenance: DataProvenance;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CreateRfqInput {
  productId?: string;
  productName: string;
  requirementDescription: string;
  quantity: number;
  unit: string;
  specificationsSummary: string;
  packagingRequirements: string;
  originCountryCode: string;
  destinationCountryCode: string;
  destinationNamedPlace: string;
  requiredDeliveryDate: string;
  preferredCurrency: string;
  preferredIncoterm: string;
  preferredIncotermPlace: string;
  requestedCertifications: string[];
  invitedSupplierIds: string[];
  submissionDeadline: string;
  additionalRequirements: string;
  publishImmediately: boolean;
}

export interface QuotationRecord {
  id: string;
  rfqId: string;
  supplierId: string;
  supplierName: string;
  revision: number;
  status: QuoteStatus;
  quantity: number;
  unit: string;
  unitPrice: string;
  currency: string;
  incoterm: string;
  namedPlace: string;
  freightIncluded: boolean;
  freightCharge: string | null;
  insuranceIncluded: boolean;
  insuranceCharge: string | null;
  otherCharges: string | null;
  productionLeadDays: number;
  estimatedDeliveryDays: number;
  paymentTerms: string;
  validityDate: string;
  commercialNotes: string;
  provenance: DataProvenance;
  submittedAtIso: string;
  updatedAtIso: string;
}

export interface SubmitQuotationInput {
  quantity: number;
  unit: string;
  unitPrice: string;
  currency: string;
  incoterm: string;
  namedPlace: string;
  freightIncluded: boolean;
  freightCharge: string | null;
  insuranceIncluded: boolean;
  insuranceCharge: string | null;
  otherCharges: string | null;
  productionLeadDays: number;
  estimatedDeliveryDays: number;
  paymentTerms: string;
  validityDate: string;
  commercialNotes: string;
  saveAsDraft?: boolean;
}

/** Deterministic backend-computed comparison row (no frontend math). */
export interface QuoteComparisonRow {
  quotationId: string;
  supplierId: string;
  supplierName: string;
  revision: number;
  status: QuoteStatus;
  quantity: number;
  unit: string;
  unitPrice: string;
  originalCurrency: string;
  comparisonCurrency: string;
  exchangeRateDate: string | null;
  exchangeRateSource: string | null;
  goodsCost: string;
  freightCost: string | null;
  insuranceCost: string | null;
  estimatedDuties: string | null;
  estimatedTaxes: string | null;
  otherCharges: string | null;
  estimatedLandedCost: string | null;
  estimatedPerUnitCost: string | null;
  incoterm: string;
  namedPlace: string;
  deliveryLeadDays: number;
  paymentTerms: string;
  validityDate: string;
  isProvisional: boolean;
  isLowestComparable: boolean;
  missingCostReasons: string[];
  normalizationNote: string;
  verificationLabel: string;
  riskSummary: string;
  provenance: DataProvenance;
}

export interface NegotiationMessage {
  id: string;
  rfqId: string;
  quotationId: string;
  senderOrgId: string;
  senderOrgName: string;
  senderRole: "buyer" | "supplier";
  messageType: "message" | "counteroffer";
  body: string;
  proposedUnitPrice?: string;
  proposedLeadDays?: number;
  proposedIncoterm?: string;
  createdAtIso: string;
}

export interface CreateNegotiationMessageInput {
  quotationId: string;
  messageType: "message" | "counteroffer";
  body: string;
  proposedUnitPrice?: string;
  proposedLeadDays?: number;
  proposedIncoterm?: string;
}

export interface QuoteAcceptanceResult {
  orderReference: string;
  orderId: string;
  rfqId: string;
  quotationId: string;
  acceptedRevision: number;
  acceptedAtIso: string;
  status: "created";
  provenance: DataProvenance;
}

export type OrderStatus =
  | "confirmed"
  | "in_production"
  | "ready_for_shipment"
  | "shipped"
  | "delivered"
  | "completed"
  | "exception"
  | "disputed"
  | "cancelled";

export interface OrderTimelineEvent {
  id: string;
  status: OrderStatus;
  label: string;
  timestampIso: string | null;
  detail: string;
  completed: boolean;
}

export interface OrderRecord {
  id: string;
  reference: string;
  sourceRfqId: string;
  sourceRfqReference: string;
  acceptedQuotationId: string;
  acceptedRevision: number;
  buyerOrgId: string;
  buyerOrgName: string;
  buyerCountryCode: string;
  destinationCountryCode: string;
  supplierOrgId: string;
  supplierOrgName: string;
  supplierCountryCode: string;
  productId?: string;
  productName: string;
  quantity: number;
  unit: string;
  /** Immutable snapshot from accepted quotation */
  agreedUnitPrice: string;
  agreedTotalAmount: string;
  agreedAmountMinorUnits: number;
  currency: string;
  incoterm: string;
  namedPlace: string;
  deliveryDeadline: string;
  paymentTerms: string;
  status: OrderStatus;
  exceptionSummary: string | null;
  timeline: OrderTimelineEvent[];
  complianceId: string;
  shipmentId: string;
  settlementId: string;
  provenance: DataProvenance;
  createdAtIso: string;
  updatedAtIso: string;
}

export type ComplianceCheckStatus =
  | "not_checked"
  | "pending_review"
  | "review_required"
  | "potential_match"
  | "reviewed"
  | "unavailable";

export type DocumentRequirementType =
  | "required"
  | "optional"
  | "applicability_unknown";

export type DocumentReviewStatus =
  | "missing"
  | "submitted"
  | "under_review"
  | "accepted"
  | "changes_requested";

export interface ComplianceCheckItem {
  id: string;
  name: string;
  status: ComplianceCheckStatus;
  detail: string;
  source: string;
  checkedAtIso: string | null;
}

export interface TradeDocumentItem {
  id: string;
  orderId: string;
  documentType: string;
  requirement: DocumentRequirementType;
  version: number;
  fileName: string | null;
  submittedBy: string | null;
  submittedAtIso: string | null;
  reviewStatus: DocumentReviewStatus;
  reviewerNotes: string | null;
  evidenceRef: string | null;
}

export interface OrderComplianceRecord {
  id: string;
  orderId: string;
  orderReference: string;
  buyerOrgId: string;
  supplierOrgId: string;
  buyerOrgName: string;
  supplierOrgName: string;
  productName: string;
  hsCodeCandidate: string | null;
  hsCodeConfirmed: boolean;
  overallStatus: ComplianceCheckStatus;
  checks: ComplianceCheckItem[];
  missingInformation: string[];
  unresolvedRisks: string[];
  documents: TradeDocumentItem[];
  provenance: DataProvenance;
  updatedAtIso: string;
}

export type ShipmentStatus =
  | "not_shipped"
  | "booked"
  | "in_transit"
  | "customs_clearance"
  | "delayed"
  | "delivered"
  | "unavailable";

export type ShipmentEventSource =
  | "Simulated Carrier"
  | "Partner update"
  | "Manual update"
  | "TradeSphere";

export interface ShipmentEvent {
  id: string;
  eventType: string;
  location: string;
  timestampIso: string;
  source: ShipmentEventSource;
  isActual: boolean;
  detail: string;
}

export interface ShipmentRecord {
  id: string;
  reference: string;
  orderId: string;
  orderReference: string;
  buyerOrgId: string;
  supplierOrgId: string;
  carrierName: string | null;
  trackingReference: string | null;
  transportMode: string;
  originLocation: string;
  transshipmentLocation: string | null;
  destinationLocation: string;
  estimatedDepartureIso: string;
  actualDepartureIso: string | null;
  estimatedArrivalIso: string;
  actualArrivalIso: string | null;
  status: ShipmentStatus;
  hasException: boolean;
  exceptionDetail: string | null;
  isStale: boolean;
  events: ShipmentEvent[];
  lastUpdatedIso: string;
  provenance: DataProvenance;
}

export type MilestoneReleaseStatus =
  | "pending"
  | "awaiting_approval"
  | "approved"
  | "released_simulated"
  | "held";

export interface SettlementMilestone {
  id: string;
  sequence: number;
  title: string;
  percentage: number;
  amountMinorUnits: number;
  amountFormatted: string;
  currency: string;
  requiredEvidence: string;
  evidenceAvailable: boolean;
  evidenceLabel: string | null;
  prerequisiteMet: boolean;
  prerequisiteLabel: string;
  approvalState: "pending" | "approved";
  releaseState: MilestoneReleaseStatus;
  approverName: string | null;
  approvedAtIso: string | null;
  releasedAtIso: string | null;
  blockReason: string | null;
}

export interface SettlementHistoryEvent {
  id: string;
  timestampIso: string;
  eventType: string;
  amountFormatted: string | null;
  details: string;
}

export interface SandboxSettlementRecord {
  id: string;
  orderId: string;
  orderReference: string;
  buyerOrgId: string;
  supplierOrgId: string;
  buyerOrgName: string;
  supplierOrgName: string;
  currency: string;
  agreedAmountMinorUnits: number;
  simulatedFundedMinorUnits: number;
  simulatedReleasedMinorUnits: number;
  hasActiveDispute: boolean;
  disputeReason: string | null;
  hasActiveHold: boolean;
  holdReason: string | null;
  milestones: SettlementMilestone[];
  history: SettlementHistoryEvent[];
  provenance: DataProvenance;
  updatedAtIso: string;
}

export type AiWorkflowType =
  | "market_research"
  | "partner_recommendations"
  | "trade_risk"
  | "negotiation_assistance"
  | "document_review"
  | "shipment_assistance"
  | "settlement_review";

export type AgentRunStatus =
  | "queued"
  | "running"
  | "awaiting_approval"
  | "completed"
  | "failed"
  | "cancelled";

export interface AgentExecutionStep {
  id: string;
  label: string;
  detail: string;
  status: "completed" | "waiting" | "failed" | "skipped";
  timestampIso: string | null;
}

export type AgentApprovalDecision =
  | "pending"
  | "approved"
  | "rejected"
  | "changes_requested";

export interface AgentApprovalRequest {
  id: string;
  runId: string;
  workflowType: AiWorkflowType;
  organizationId: string;
  proposedAction: string;
  targetEntityType: string;
  targetEntityRef: string;
  resourceVersion: string;
  expectedConsequences: string;
  evidenceSummary: string[];
  missingInformation: string[];
  draftNote: string;
  reviewerNotes: string | null;
  approverName: string | null;
  decision: AgentApprovalDecision;
  decidedAtIso: string | null;
  expiresAtIso: string;
}

export interface AgentRunRecord {
  id: string;
  reference: string;
  workflowType: AiWorkflowType;
  organizationId: string;
  organizationName: string;
  contextLabel: string;
  targetEntityId?: string;
  targetEntityRef?: string;
  initiatedBy: string;
  status: AgentRunStatus;
  steps: AgentExecutionStep[];
  resultSummary: string;
  findings: {
    title: string;
    severity: "info" | "warning" | "danger";
    detail: string;
  }[];
  evidenceReferences: EvidenceReference[];
  missingInformation: string[];
  warningsAndLimitations: string[];
  suggestedNextSteps: string[];
  approvalRequest?: AgentApprovalRequest;
  provenance: DataProvenance;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface StartAgentRunInput {
  workflowType: AiWorkflowType;
  contextLabel: string;
  targetEntityId?: string;
  targetEntityRef?: string;
  parameters: Record<string, string>;
}

export interface AdminVerificationItem {
  id: string;
  organizationId: string;
  organizationName: string;
  countryCode: string;
  submittedAtIso: string;
  status: "pending_review" | "approved" | "rejected" | "changes_requested";
  evidenceFiles: string[];
  reviewerNote: string | null;
  decidedBy: string | null;
  decidedAtIso: string | null;
}

export interface AdminAuditEntry {
  id: string;
  actor: string;
  action: string;
  resourceRef: string;
  timestampIso: string;
  outcome: string;
  requestId: string;
}

export interface OverviewDashboardData {
  periodLabel: string;
  provenance: DataProvenance;
  lastUpdatedIso: string;
  kpis: OverviewKpi[];
  trendSeries: TradeTrendPoint[];
  priorityQueue: PriorityQueueItem[];
  recentOrders: RecentOrderItem[];
  aiInsight: ContextualAiInsight;
}
