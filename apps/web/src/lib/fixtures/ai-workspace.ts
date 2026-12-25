import type {
  AgentRunRecord,
  AiWorkflowType,
} from "@/lib/types/platform";

export interface WorkflowDefinition {
  id: AiWorkflowType;
  label: string;
  description: string;
  supportedInRecordedDemo: boolean;
  supportedInApiMode: boolean;
}

export const AI_WORKFLOW_CATALOG: WorkflowDefinition[] = [
  {
    id: "market_research",
    label: "Market opportunity research",
    description:
      "Evaluate corridor demand, trade flows, and indicative tariff access.",
    supportedInRecordedDemo: true,
    supportedInApiMode: false,
  },
  {
    id: "partner_recommendations",
    label: "Supplier and buyer recommendations",
    description:
      "Match eligible trading partners with documented capabilities and evidence.",
    supportedInRecordedDemo: true,
    supportedInApiMode: false,
  },
  {
    id: "trade_risk",
    label: "Trade risk assessment",
    description:
      "Review order, partner, or RFQ compliance readiness, screening, and missing evidence.",
    supportedInRecordedDemo: true,
    supportedInApiMode: false,
  },
  {
    id: "negotiation_assistance",
    label: "Negotiation assistance",
    description:
      "Draft non-binding counteroffer recommendations for human review.",
    supportedInRecordedDemo: true,
    supportedInApiMode: false,
  },
  {
    id: "document_review",
    label: "Document review assistance",
    description:
      "Inspect trade document checklists and highlight missing or mismatched fields.",
    supportedInRecordedDemo: false,
    supportedInApiMode: false,
  },
  {
    id: "shipment_assistance",
    label: "Shipment exception assistance",
    description:
      "Investigate carrier delays and summarize schedule impact.",
    supportedInRecordedDemo: false,
    supportedInApiMode: false,
  },
  {
    id: "settlement_review",
    label: "Settlement evidence review",
    description:
      "Summarize available and missing prerequisite evidence for sandbox milestones.",
    supportedInRecordedDemo: false,
    supportedInApiMode: false,
  },
];

/**
 * Recorded demonstration agent runs explicitly labeled RECORDED DEMO.
 * Represents structured public tool steps and evidence without invoking an LLM.
 */
export const INITIAL_AGENT_RUNS: AgentRunRecord[] = [
  {
    id: "agt-demo-001",
    reference: "AGT-DEMO-001",
    workflowType: "trade_risk",
    organizationId: "mock-org-nbk-trading",
    organizationName: "NBK Trading Co. Ltd.",
    contextLabel: "Order ORD-2026-001 • India → Germany (Cotton T-shirts)",
    targetEntityId: "ord-2026-001",
    targetEntityRef: "ORD-2026-001",
    initiatedBy: "Aisha Salim",
    status: "awaiting_approval",
    steps: [
      {
        id: "st-1",
        label: "Order context loaded",
        detail: "Loaded ORD-2026-001 terms (10,000 pcs, CIF Hamburg, USD 24,000.00).",
        status: "completed",
        timestampIso: "2026-12-23T10:24:10Z",
      },
      {
        id: "st-2",
        label: "Document checklist retrieved",
        detail: "Retrieved 6 checklist items; Commercial Invoice accepted, Packing List submitted.",
        status: "completed",
        timestampIso: "2026-12-23T10:24:22Z",
      },
      {
        id: "st-3",
        label: "Screening evidence reviewed",
        detail: "Verified demo organization profiles; export/import restriction check is not_checked.",
        status: "completed",
        timestampIso: "2026-12-23T10:24:35Z",
      },
      {
        id: "st-4",
        label: "Missing requirements identified",
        detail: "Flagged missing Bill of Lading, Certificate of Origin, and Insurance Certificate.",
        status: "completed",
        timestampIso: "2026-12-23T10:24:48Z",
      },
      {
        id: "st-5",
        label: "Recommendation prepared",
        detail: "Prepared draft compliance review note for human decision.",
        status: "completed",
        timestampIso: "2026-12-23T10:25:01Z",
      },
      {
        id: "st-6",
        label: "Human review requested",
        detail: "Awaiting authorized reviewer decision on draft recommendation.",
        status: "waiting",
        timestampIso: "2026-12-23T10:25:02Z",
      },
    ],
    resultSummary:
      "Recorded snapshot: ORD-2026-001 cannot be treated as compliance-cleared because Bill of Lading is missing, HS 6109.10 is unconfirmed, and export/import restriction screening is not_checked.",
    findings: [
      {
        title: "Missing required shipping documents",
        severity: "danger",
        detail: "Bill of Lading (B/L), Certificate of Origin, and Insurance Certificate are missing.",
      },
      {
        title: "HS classification pending review",
        severity: "warning",
        detail: "HS 6109.10 candidate requires customs review before clearance.",
      },
      {
        title: "No definitive compliance clearance",
        severity: "info",
        detail: "Settlement milestone eligibility remains governed by deterministic rules.",
      },
    ],
    evidenceReferences: [
      {
        sourceId: "doc-ord1-ci",
        sourceName: "Commercial Invoice (CI-ORD-2026-001-v1-sample.pdf)",
        retrievedAtIso: "2026-12-23T10:24:22Z",
        mode: "DEMO DATA",
      },
      {
        sourceId: "doc-ord1-pl",
        sourceName: "Packing List (PL-ORD-2026-001-v1-sample.pdf)",
        retrievedAtIso: "2026-12-23T10:24:22Z",
        mode: "DEMO DATA",
      },
      {
        sourceId: "chk-4",
        sourceName: "Compliance Screening Record (ORD-2026-001)",
        retrievedAtIso: "2026-12-23T10:24:35Z",
        mode: "RECORDED DEMO",
      },
    ],
    missingInformation: [
      "Bill of Lading (B/L) not uploaded",
      "Certificate of Origin not uploaded",
      "Export/import restriction screening not_checked",
    ],
    warningsAndLimitations: [
      "Recorded demo snapshot — does not reflect live LLM inference.",
      "Approving this draft recommendation does not grant legal trade clearance or release funds.",
    ],
    suggestedNextSteps: [
      "Request missing Bill of Lading and Certificate of Origin from supplier.",
      "Confirm HS 6109.10 applicability with customs broker.",
    ],
    approvalRequest: {
      id: "apr-demo-001",
      runId: "agt-demo-001",
      workflowType: "trade_risk",
      organizationId: "mock-org-nbk-trading",
      proposedAction: "Approve draft trade risk review note",
      targetEntityType: "Order",
      targetEntityRef: "ORD-2026-001",
      resourceVersion: "v1",
      expectedConsequences:
        "Records human acknowledgment of missing documents and keeps shipment/settlement gates active.",
      evidenceSummary: [
        "CI-ORD-2026-001-v1-sample.pdf (Accepted)",
        "PL-ORD-2026-001-v1-sample.pdf (Submitted)",
      ],
      missingInformation: [
        "Bill of Lading (B/L)",
        "Export/import restriction check",
      ],
      draftNote:
        "Hold final shipment clearance and Milestone 2 release until Bill of Lading is accepted and HS 6109.10 is confirmed.",
      reviewerNotes: null,
      approverName: null,
      decision: "pending",
      decidedAtIso: null,
      expiresAtIso: "2027-01-31T23:59:59Z",
    },
    provenance: "RECORDED DEMO",
    createdAtIso: "2026-12-23T10:24:10Z",
    updatedAtIso: "2026-12-23T10:25:02Z",
  },
  {
    id: "agt-demo-002",
    reference: "AGT-DEMO-002",
    workflowType: "market_research",
    organizationId: "mock-org-nbk-trading",
    organizationName: "NBK Trading Co. Ltd.",
    contextLabel: "Cotton T-shirts (HS 6109) • India → Germany",
    initiatedBy: "Aisha Salim",
    status: "completed",
    steps: [
      {
        id: "st-m1",
        label: "Research parameters validated",
        detail: "Scoped to HS 6109 exports from IN to DE (2020–2024).",
        status: "completed",
        timestampIso: "2026-12-22T15:10:05Z",
      },
      {
        id: "st-m2",
        label: "Simulated market dataset queried",
        detail: "Retrieved top 5 destination markets from sample fixture.",
        status: "completed",
        timestampIso: "2026-12-22T15:10:18Z",
      },
      {
        id: "st-m3",
        label: "Market summary prepared",
        detail: "Highlighted Germany (#2) and US (#1) in sample comparison.",
        status: "completed",
        timestampIso: "2026-12-22T15:10:29Z",
      },
    ],
    resultSummary:
      "Recorded demo summary: Sample dataset ranks US and Germany among top destinations for cotton apparel, subject to EU labeling and Rules of Origin checks.",
    findings: [
      {
        title: "Germany ranked #2 in sample corridor",
        severity: "info",
        detail: "Simulated market value $4.21B with 12.0% indicative tariff reference.",
      },
    ],
    evidenceReferences: [
      {
        sourceId: "mi-sample-01",
        sourceName: "TradeSphere Simulated Market Intelligence Fixture",
        retrievedAtIso: "2026-12-22T15:10:18Z",
        mode: "SIMULATED",
      },
    ],
    missingInformation: ["Live UN Comtrade API snapshot not connected"],
    warningsAndLimitations: [
      "Recorded demo run using simulated market figures.",
    ],
    suggestedNextSteps: [
      "Review verified-format suppliers in Discover for HS 6109.",
    ],
    provenance: "RECORDED DEMO",
    createdAtIso: "2026-12-22T15:10:05Z",
    updatedAtIso: "2026-12-22T15:10:29Z",
  },
  {
    id: "agt-demo-003",
    reference: "AGT-DEMO-003",
    workflowType: "negotiation_assistance",
    organizationId: "mock-org-nbk-trading",
    organizationName: "NBK Trading Co. Ltd.",
    contextLabel: "RFQ-2026-001 • Non-binding counteroffer draft",
    targetEntityId: "rfq-2026-001",
    targetEntityRef: "RFQ-2026-001",
    initiatedBy: "Aisha Salim",
    status: "awaiting_approval",
    steps: [
      {
        id: "st-n1",
        label: "RFQ and quotation terms loaded",
        detail: "Loaded RFQ-2026-001 (10,000 pcs, CIF Hamburg).",
        status: "completed",
        timestampIso: "2026-12-23T11:00:00Z",
      },
      {
        id: "st-n2",
        label: "Draft counteroffer prepared",
        detail: "Prepared non-binding counteroffer draft for buyer review.",
        status: "completed",
        timestampIso: "2026-12-23T11:00:15Z",
      },
      {
        id: "st-n3",
        label: "Human review requested",
        detail: "Awaiting buyer approval before manual review in Negotiation.",
        status: "waiting",
        timestampIso: "2026-12-23T11:00:16Z",
      },
    ],
    resultSummary:
      "Prepared a non-binding counteroffer draft targeting USD 2.48/pc CIF Hamburg with a 32-day delivery window.",
    findings: [
      {
        title: "Non-binding draft only",
        severity: "info",
        detail: "Approved drafts must still be reviewed and sent manually in the RFQ Negotiation thread.",
      },
    ],
    evidenceReferences: [
      {
        sourceId: "rfq-2026-001",
        sourceName: "RFQ-2026-001 Commercial Terms",
        retrievedAtIso: "2026-12-23T11:00:00Z",
        mode: "DEMO DATA",
      },
    ],
    missingInformation: [],
    warningsAndLimitations: [
      "Recorded demo draft; agents never send binding offers or expose confidential budgets.",
    ],
    suggestedNextSteps: [
      "Approve or adjust the draft note, then review in RFQ-2026-001 Negotiation.",
    ],
    approvalRequest: {
      id: "apr-demo-003",
      runId: "agt-demo-003",
      workflowType: "negotiation_assistance",
      organizationId: "mock-org-nbk-trading",
      proposedAction: "Approve non-binding counteroffer draft",
      targetEntityType: "RFQ",
      targetEntityRef: "RFQ-2026-001",
      resourceVersion: "Rev #1",
      expectedConsequences:
        "Marks the draft approved for manual submission in the RFQ negotiation thread.",
      evidenceSummary: ["Current offer: USD 2.58/pc CIF Hamburg (38 days)"],
      missingInformation: [],
      draftNote:
        "We can proceed toward order confirmation if unit price is adjusted to USD 2.48/pc CIF Hamburg with a 32-day delivery schedule.",
      reviewerNotes: null,
      approverName: null,
      decision: "pending",
      decidedAtIso: null,
      expiresAtIso: "2027-01-31T23:59:59Z",
    },
    provenance: "RECORDED DEMO",
    createdAtIso: "2026-12-23T11:00:00Z",
    updatedAtIso: "2026-12-23T11:00:16Z",
  },
];
