import { apiRequest, getApiMode } from "@/lib/api/client";
import {
  INITIAL_ADMIN_STORE,
  type MockAdminStore,
} from "@/lib/fixtures/admin";
import type {
  AdminVerificationItem,
  OrganizationSummary,
} from "@/lib/types/platform";

const ADMIN_STORE_KEY = "tradesphere_phase6_admin_store";
let inMemoryAdminStore: MockAdminStore | null = null;

function readAdminStore(): MockAdminStore {
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(ADMIN_STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MockAdminStore;
        inMemoryAdminStore = parsed;
        return parsed;
      }
    } catch {
      // Fallback to in-memory store.
    }
  }
  if (!inMemoryAdminStore) {
    inMemoryAdminStore = structuredClone(INITIAL_ADMIN_STORE);
  }
  return inMemoryAdminStore;
}

function writeAdminStore(store: MockAdminStore): void {
  inMemoryAdminStore = store;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(ADMIN_STORE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota issues.
    }
  }
}

interface BackendVerificationRecord {
  id: string;
  organizationId: string;
  organization?: { legalName?: string; primaryCountryCode?: string };
  status?: string;
  submittedAt?: string;
  createdAt?: string;
  documents?: { originalFileName?: string }[];
}

function mapVerificationStatus(raw?: string): AdminVerificationItem["status"] {
  if (raw === "APPROVED" || raw === "VERIFIED") return "approved";
  if (raw === "REJECTED") return "rejected";
  if (raw === "NEEDS_MORE_INFO" || raw === "CHANGES_REQUESTED") {
    return "changes_requested";
  }
  return "pending_review";
}

export async function fetchAdminStore(options: {
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<MockAdminStore> {
  if (options.viewerOrganization.role !== "admin") {
    throw new Error(
      "Unauthorized: Platform Administrator role required to access Administration.",
    );
  }

  if (getApiMode() === "mock") {
    return structuredClone(readAdminStore());
  }

  const res = await apiRequest<
    { items?: BackendVerificationRecord[] } | BackendVerificationRecord[]
  >("/admin/verifications", {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });

  const list = Array.isArray(res) ? res : (res.items ?? []);
  return {
    verifications: list.map((v) => ({
      id: v.id,
      organizationId: v.organizationId,
      organizationName: v.organization?.legalName ?? v.organizationId,
      countryCode: v.organization?.primaryCountryCode ?? "—",
      submittedAtIso: v.submittedAt ?? v.createdAt ?? new Date().toISOString(),
      status: mapVerificationStatus(v.status),
      evidenceFiles: (v.documents ?? []).map(
        (d) => d.originalFileName ?? "Verification document",
      ),
      reviewerNote: null,
      decidedBy: null,
      decidedAtIso: null,
    })),
    auditLogs: [],
  };
}

export async function reviewAdminVerification(options: {
  verificationId: string;
  decision: Exclude<AdminVerificationItem["status"], "pending_review">;
  reviewerNote: string;
  actorName: string;
  actorOrg: OrganizationSummary;
  token?: string;
}): Promise<MockAdminStore> {
  if (options.actorOrg.role !== "admin") {
    throw new Error("Unauthorized: Administrator role required.");
  }

  if (getApiMode() === "mock") {
    const store = readAdminStore();
    const item = store.verifications.find(
      (v) => v.id === options.verificationId,
    );
    if (!item) throw new Error("Verification item not found.");

    const nowIso = new Date().toISOString();
    item.status = options.decision;
    item.reviewerNote = options.reviewerNote || null;
    item.decidedBy = options.actorName;
    item.decidedAtIso = nowIso;

    store.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actor: `${options.actorName} (Admin)`,
      action: `Verification decision: ${options.decision.replace("_", " ")}`,
      resourceRef: item.organizationName,
      timestampIso: nowIso,
      outcome: options.decision.replace("_", " "),
      requestId: `req-demo-${Date.now().toString().slice(-4)}`,
    });

    writeAdminStore(store);
    return structuredClone(store);
  }

  const backendDecision =
    options.decision === "approved"
      ? "APPROVED"
      : options.decision === "rejected"
        ? "REJECTED"
        : "NEEDS_MORE_INFO";

  await apiRequest(
    `/admin/verifications/${encodeURIComponent(options.verificationId)}/reviews`,
    {
      method: "POST",
      body: {
        decision: backendDecision,
        notes: options.reviewerNote,
      },
      token: options.token,
    },
  );

  return fetchAdminStore({
    viewerOrganization: options.actorOrg,
    token: options.token,
  });
}
