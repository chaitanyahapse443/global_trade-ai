import { apiRequest, getApiMode } from "@/src/api/client";
import {
  DEMO_AGENT_RUNS,
  DEMO_HOME_SUMMARY,
  DEMO_ORDERS,
  DEMO_PARTNERS,
  DEMO_PRODUCTS,
  DEMO_SECONDARY_DATA,
  DEMO_SHIPMENTS,
} from "@/src/fixtures/demo-data";
import type {
  MobileAgentRun,
  MobileHomeSummary,
  MobileOrder,
  MobilePartner,
  MobileProduct,
  MobileSecondaryData,
  MobileShipment,
  OrganizationSummary,
} from "@/src/types/platform";

let demoRunsStore: MobileAgentRun[] = JSON.parse(JSON.stringify(DEMO_AGENT_RUNS));

export function resetDemoState(): void {
  demoRunsStore = JSON.parse(JSON.stringify(DEMO_AGENT_RUNS));
}

export async function fetchMobileOrganizationDetail(
  org: OrganizationSummary,
  token?: string,
): Promise<OrganizationSummary & { businessType?: string }> {
  if (getApiMode() === "mock" || org.id === "platform-admin") {
    return org;
  }
  const raw = await apiRequest<{
    id: string;
    legalName?: string;
    tradeName?: string;
    countryCode?: string;
    businessType?: string;
    verificationStatus?: string;
  }>(`/organizations/${encodeURIComponent(org.id)}`, {
    method: "GET",
    token,
    organizationId: org.id,
  });
  const mappedStatus =
    raw.verificationStatus === "VERIFIED" || raw.verificationStatus === "verified"
      ? "verified"
      : raw.verificationStatus === "UNVERIFIED" || raw.verificationStatus === "unverified"
        ? "unverified"
        : "pending_review";
  return {
    ...org,
    name: raw.tradeName || raw.legalName || org.name,
    countryCode: raw.countryCode ?? org.countryCode,
    verificationStatus: raw.verificationStatus
      ? mappedStatus
      : org.verificationStatus,
    businessType: raw.businessType,
  };
}

export async function fetchMobileHome(
  org: OrganizationSummary,
): Promise<MobileHomeSummary> {
  if (getApiMode() === "mock") {
    return DEMO_HOME_SUMMARY;
  }
  // In API mode, overview aggregation is not yet implemented by Members 2/3.
  return {
    activeOrdersCount: null,
    openRfqsCount: null,
    shipmentsCount: null,
    pendingApprovalsCount: null,
    priorityTasks: [],
    recentOrder: null,
    provenance: "LIVE SOURCE",
  };
  void org;
}

interface BackendProduct {
  id: string;
  organizationId: string;
  organization?: { legalName?: string; tradeName?: string };
  category?: { name?: string };
  sku: string;
  name: string;
  shortDescription?: string;
  hsCode?: string | null;
  hsCodeSource?: string | null;
  countryOfOriginCode?: string;
  moqQuantity?: string | number;
  unitOfMeasureCode?: string;
  currencyCode?: string;
  unitPriceMin?: string;
  leadTimeMinDays?: number | null;
  leadTimeMaxDays?: number | null;
  status?: string;
  isDemoData?: boolean;
}

function adaptProduct(raw: BackendProduct): MobileProduct {
  return {
    id: raw.id,
    sku: raw.sku,
    name: raw.name,
    category: raw.category?.name ?? "General",
    supplierId: raw.organizationId,
    supplierName:
      raw.organization?.tradeName ||
      raw.organization?.legalName ||
      raw.organizationId,
    countryCode: raw.countryOfOriginCode ?? "—",
    moq: Math.max(1, Math.round(Number(raw.moqQuantity ?? 1))),
    moqUnit: raw.unitOfMeasureCode ?? "pcs",
    indicativeUnitPrice: raw.unitPriceMin ?? "0.00",
    currency: raw.currencyCode ?? "USD",
    status: raw.status === "PUBLISHED" ? "active" : "draft",
    description: raw.shortDescription ?? "",
    specifications: raw.leadTimeMinDays
      ? [
          {
            label: "Lead time",
            value: raw.leadTimeMaxDays
              ? `${raw.leadTimeMinDays}–${raw.leadTimeMaxDays} days`
              : `${raw.leadTimeMinDays} days`,
          },
        ]
      : [],
    certificates: [],
    hsCodeCandidate: raw.hsCode ?? null,
    hsCodeSource: raw.hsCodeSource ?? null,
    provenance: raw.isDemoData ? "DEMO DATA" : "LIVE SOURCE",
  };
}

export async function fetchMobileProducts(options: {
  search?: string;
  viewerOrg: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<MobileProduct[]> {
  if (getApiMode() === "mock") {
    const q = options.search?.trim().toLowerCase() ?? "";
    return DEMO_PRODUCTS.filter((p) => {
      if (p.status !== "active") {
        const isOwner =
          options.viewerOrg.role === "supplier" &&
          options.viewerOrg.id === p.supplierId;
        if (!isOwner && options.viewerOrg.role !== "admin") return false;
      }
      if (!q) return true;
      return [p.name, p.sku, p.supplierName, p.category, p.hsCodeCandidate ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }

  const params = new URLSearchParams();
  if (options.search?.trim()) params.set("search", options.search.trim());
  const qs = params.toString();
  const res = await apiRequest<{ items: BackendProduct[] }>(
    qs ? `/products?${qs}` : "/products",
    {
      method: "GET",
      token: options.token,
      organizationId: options.viewerOrg.id,
      signal: options.signal,
    },
  );
  return (res.items ?? []).map(adaptProduct);
}

export async function fetchMobileProductById(options: {
  id: string;
  viewerOrg: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<MobileProduct> {
  if (getApiMode() === "mock") {
    const found = DEMO_PRODUCTS.find((p) => p.id === options.id);
    if (!found) throw new Error("Product not found.");
    if (
      found.status !== "active" &&
      options.viewerOrg.role === "buyer"
    ) {
      throw new Error("Product is not published for buyer access.");
    }
    return found;
  }

  const raw = await apiRequest<BackendProduct>(
    `/products/${encodeURIComponent(options.id)}`,
    {
      method: "GET",
      token: options.token,
      organizationId: options.viewerOrg.id,
      signal: options.signal,
    },
  );
  return adaptProduct(raw);
}

export async function fetchMobilePartners(
  partnerType: "supplier" | "buyer",
): Promise<MobilePartner[]> {
  if (getApiMode() === "mock") {
    return DEMO_PARTNERS.filter((p) => p.partnerType === partnerType);
  }
  throw new Error(
    "Partner discovery API is not yet deployed by the Intelligence service.",
  );
}

export async function fetchMobileOrders(
  viewerOrg: OrganizationSummary,
): Promise<MobileOrder[]> {
  if (getApiMode() === "mock") {
    return DEMO_ORDERS.filter((o) => {
      if (viewerOrg.role === "admin") return true;
      if (viewerOrg.role === "buyer") return o.buyerOrgId === viewerOrg.id;
      return o.supplierOrgId === viewerOrg.id;
    });
  }
  throw new Error("Orders API is not yet deployed by Trade Operations.");
}

export async function fetchMobileOrderById(
  id: string,
  viewerOrg: OrganizationSummary,
): Promise<MobileOrder> {
  const list = await fetchMobileOrders(viewerOrg);
  const found = list.find((o) => o.id === id);
  if (!found) throw new Error("Order not found or unauthorized.");
  return found;
}

export async function fetchMobileShipments(
  viewerOrg: OrganizationSummary,
): Promise<MobileShipment[]> {
  if (getApiMode() === "mock") {
    const orders = await fetchMobileOrders(viewerOrg);
    const orderIds = new Set(orders.map((o) => o.id));
    return DEMO_SHIPMENTS.filter((s) => orderIds.has(s.orderId));
  }
  throw new Error("Logistics API is not yet deployed by Trade Operations.");
}

export async function fetchMobileShipmentById(
  id: string,
  viewerOrg: OrganizationSummary,
): Promise<MobileShipment> {
  const list = await fetchMobileShipments(viewerOrg);
  const found = list.find((s) => s.id === id);
  if (!found) throw new Error("Shipment not found or unauthorized.");
  return found;
}

export async function fetchMobileAgentRuns(): Promise<MobileAgentRun[]> {
  if (getApiMode() === "mock") {
    return demoRunsStore;
  }
  throw new Error(
    "AI Workspace endpoints are not yet deployed by the Intelligence service.",
  );
}

export async function fetchMobileAgentRunById(
  id: string,
): Promise<MobileAgentRun> {
  const list = await fetchMobileAgentRuns();
  const found = list.find((r) => r.id === id);
  if (!found) throw new Error("Agent run not found.");
  return found;
}

export async function decideMobileDemoApproval(
  runId: string,
  decision: "approved" | "rejected" | "changes_requested",
): Promise<MobileAgentRun> {
  if (getApiMode() !== "mock") {
    throw new Error("Agent approval endpoint is unavailable in API mode.");
  }
  const existing = demoRunsStore.find((r) => r.id === runId);
  if (!existing) throw new Error("Agent run not found.");
  if (
    existing.approvalDecision === "approved" ||
    existing.approvalDecision === "rejected"
  ) {
    throw new Error(
      `Decision already recorded (${existing.approvalDecision}) for this run.`,
    );
  }
  demoRunsStore = demoRunsStore.map((r) =>
    r.id === runId
      ? {
          ...r,
          approvalDecision: decision,
          status:
            decision === "approved"
              ? "completed"
              : decision === "rejected"
                ? "cancelled"
                : "awaiting_approval",
        }
      : r,
  );
  const updated = demoRunsStore.find((r) => r.id === runId);
  if (!updated) throw new Error("Agent run not found.");
  return updated;
}

export async function fetchMobileSecondaryData(): Promise<MobileSecondaryData> {
  if (getApiMode() === "mock") {
    return DEMO_SECONDARY_DATA;
  }
  throw new Error("Secondary trade & finance APIs are not yet deployed.");
}
