import type {
  AdminAuditEntry,
  AdminVerificationItem,
} from "@/lib/types/platform";

export interface MockAdminStore {
  verifications: AdminVerificationItem[];
  auditLogs: AdminAuditEntry[];
}

export const INITIAL_ADMIN_STORE: MockAdminStore = {
  verifications: [
    {
      id: "ver-demo-001",
      organizationId: "mock-org-nbk-eu",
      organizationName: "NBK Europe GmbH",
      countryCode: "DE",
      submittedAtIso: "2026-12-22T10:00:00Z",
      status: "pending_review",
      evidenceFiles: [
        "Commercial_Register_Extract_Sample.pdf (1.2 MB)",
        "EORI_Pending_Note.txt (12 KB)",
      ],
      reviewerNote: null,
      decidedBy: null,
      decidedAtIso: null,
    },
    {
      id: "ver-demo-002",
      organizationId: "mock-org-med-metals",
      organizationName: "Mediterranean Metals S.p.A. (Sample)",
      countryCode: "IT",
      submittedAtIso: "2026-12-20T09:30:00Z",
      status: "pending_review",
      evidenceFiles: ["Chamber_Extract_Demo.pdf (890 KB)"],
      reviewerNote: null,
      decidedBy: null,
      decidedAtIso: null,
    },
  ],
  auditLogs: [
    {
      id: "aud-1",
      actor: "aisha.salim@nbktrading.example (Buyer)",
      action: "Submitted order compliance review",
      resourceRef: "ORD-2026-001",
      timestampIso: "2026-12-23T10:24:10Z",
      outcome: "Queued (Human review)",
      requestId: "req-demo-1001",
    },
    {
      id: "aud-2",
      actor: "rajesh.nair@deccantextiles.example (Supplier)",
      action: "Uploaded document metadata (v1)",
      resourceRef: "PL-ORD-2026-001-v1-sample.pdf",
      timestampIso: "2026-12-22T08:40:00Z",
      outcome: "Submitted for review",
      requestId: "req-demo-0994",
    },
    {
      id: "aud-3",
      actor: "vikram.mehta@nbkglobaltrade.example (Admin)",
      action: "Reviewed organization dossier",
      resourceRef: "NBK Trading Co. Ltd.",
      timestampIso: "2026-12-20T09:18:00Z",
      outcome: "Demo verified",
      requestId: "req-demo-0950",
    },
  ],
};
