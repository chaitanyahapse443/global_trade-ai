import { apiRequest, getApiMode } from "@/lib/api/client";
import { createOrderFromAcceptedQuotation } from "@/lib/api/transactions";
import { SUPPLIER_FIXTURES } from "@/lib/fixtures/discovery";
import {
  buildMockComparisonRows,
  INITIAL_PROCUREMENT_STORE,
  type MockProcurementStore,
} from "@/lib/fixtures/rfqs";
import type {
  CreateNegotiationMessageInput,
  CreateRfqInput,
  NegotiationMessage,
  OrganizationSummary,
  QuotationRecord,
  QuoteAcceptanceResult,
  QuoteComparisonRow,
  RfqRecord,
  RfqStatus,
  SubmitQuotationInput,
} from "@/lib/types/platform";

const STORE_STORAGE_KEY = "tradesphere_phase4_rfq_store";

let inMemoryStore: MockProcurementStore | null = null;

function readMockStore(): MockProcurementStore {
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(STORE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MockProcurementStore;
        inMemoryStore = parsed;
        return parsed;
      }
    } catch {
      // Fall back to initial store if storage is unavailable.
    }
  }
  if (!inMemoryStore) {
    inMemoryStore = structuredClone(INITIAL_PROCUREMENT_STORE);
  }
  return inMemoryStore;
}

function writeMockStore(store: MockProcurementStore): void {
  inMemoryStore = store;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors in restricted environments.
    }
  }
}

export interface RfqFilterParams {
  search?: string;
  status?: RfqStatus | "";
}

export async function fetchRfqs(options: {
  viewerOrganization: OrganizationSummary;
  filters?: RfqFilterParams;
  token?: string;
  signal?: AbortSignal;
}): Promise<RfqRecord[]> {
  const { viewerOrganization, filters } = options;

  if (getApiMode() === "mock") {
    const store = readMockStore();
    const query = filters?.search?.trim().toLowerCase() ?? "";
    const status = filters?.status ?? "";

    const visible = store.rfqs.filter((rfq) => {
      if (viewerOrganization.role === "buyer") {
        if (rfq.buyerOrgId !== viewerOrganization.id) return false;
      } else if (viewerOrganization.role === "supplier") {
        if (rfq.status === "draft") return false;
        const invited = rfq.invitedSuppliers.some(
          (s) => s.supplierId === viewerOrganization.id,
        );
        if (!invited) return false;
      }

      if (status && rfq.status !== status) return false;
      if (query) {
        const haystack = [
          rfq.reference,
          rfq.productName,
          rfq.buyerOrgName,
          rfq.destinationNamedPlace,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return structuredClone(
      visible.sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso)),
    );
  }

  const params = new URLSearchParams();
  if (filters?.search?.trim()) params.set("q", filters.search.trim());
  if (filters?.status) params.set("status", filters.status);
  const qs = params.toString();

  return apiRequest<RfqRecord[]>(qs ? `/rfqs?${qs}` : "/rfqs", {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}

export async function fetchRfqById(options: {
  id: string;
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<RfqRecord> {
  if (getApiMode() === "mock") {
    const store = readMockStore();
    const rfq = store.rfqs.find((item) => item.id === options.id);
    if (!rfq) {
      throw new Error("RFQ record not found.");
    }
    const { viewerOrganization } = options;
    if (
      viewerOrganization.role === "buyer" &&
      rfq.buyerOrgId !== viewerOrganization.id
    ) {
      throw new Error("Unauthorized: RFQ belongs to another buyer organization.");
    }
    if (viewerOrganization.role === "supplier") {
      const invited = rfq.invitedSuppliers.some(
        (s) => s.supplierId === viewerOrganization.id,
      );
      if (rfq.status === "draft" || !invited) {
        throw new Error(
          "Unauthorized: Your supplier organization is not invited to this RFQ.",
        );
      }
    }
    return structuredClone(rfq);
  }

  return apiRequest<RfqRecord>(`/rfqs/${encodeURIComponent(options.id)}`, {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}

export async function createRfq(options: {
  input: CreateRfqInput;
  buyerOrg: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<RfqRecord> {
  if (getApiMode() === "mock") {
    const store = readMockStore();
    const nowIso = new Date().toISOString();
    const nextNum = store.rfqs.length + 1;
    const reference = `RFQ-2026-${String(nextNum).padStart(3, "0")}`;

    const invitedSuppliers = options.input.invitedSupplierIds.map((supId) => {
      const sup = SUPPLIER_FIXTURES.find((s) => s.id === supId);
      return {
        supplierId: supId,
        supplierName: sup?.companyName ?? supId,
        countryCode: sup?.countryCode ?? "IN",
        countryName: sup?.countryName ?? "India",
        responded: false,
      };
    });

    const created: RfqRecord = {
      id: `rfq-${Date.now()}`,
      reference,
      buyerOrgId: options.buyerOrg.id,
      buyerOrgName: options.buyerOrg.name,
      productId: options.input.productId,
      productName: options.input.productName,
      requirementDescription: options.input.requirementDescription,
      quantity: options.input.quantity,
      unit: options.input.unit,
      specificationsSummary: options.input.specificationsSummary,
      packagingRequirements: options.input.packagingRequirements,
      originCountryCode: options.input.originCountryCode,
      destinationCountryCode: options.input.destinationCountryCode,
      destinationNamedPlace: options.input.destinationNamedPlace,
      requiredDeliveryDate: options.input.requiredDeliveryDate,
      preferredCurrency: options.input.preferredCurrency,
      preferredIncoterm: options.input.preferredIncoterm,
      preferredIncotermPlace: options.input.preferredIncotermPlace,
      requestedCertifications: options.input.requestedCertifications,
      invitedSuppliers,
      submissionDeadline: options.input.submissionDeadline,
      additionalRequirements: options.input.additionalRequirements,
      status: options.input.publishImmediately ? "published" : "draft",
      quoteCount: 0,
      provenance: "DEMO DATA",
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    store.rfqs.unshift(created);
    writeMockStore(store);
    return structuredClone(created);
  }

  return apiRequest<RfqRecord>("/rfqs", {
    method: "POST",
    body: options.input,
    token: options.token,
    signal: options.signal,
  });
}

export async function publishRfq(options: {
  rfqId: string;
  buyerOrg: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<RfqRecord> {
  if (getApiMode() === "mock") {
    const store = readMockStore();
    const rfq = store.rfqs.find((r) => r.id === options.rfqId);
    if (!rfq) throw new Error("RFQ not found.");
    if (rfq.buyerOrgId !== options.buyerOrg.id) {
      throw new Error("Unauthorized: only the owning buyer can publish.");
    }
    if (rfq.status !== "draft") {
      throw new Error(`Cannot publish RFQ from status '${rfq.status}'.`);
    }
    if (rfq.invitedSuppliers.length === 0) {
      throw new Error("Select at least one supplier before publishing.");
    }
    rfq.status = "published";
    rfq.updatedAtIso = new Date().toISOString();
    writeMockStore(store);
    return structuredClone(rfq);
  }

  return apiRequest<RfqRecord>(
    `/rfqs/${encodeURIComponent(options.rfqId)}/publish`,
    {
      method: "POST",
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function fetchQuotationsForRfq(options: {
  rfqId: string;
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<QuotationRecord[]> {
  if (getApiMode() === "mock") {
    const store = readMockStore();
    const quotes = store.quotations.filter((q) => {
      if (q.rfqId !== options.rfqId) return false;
      // Enforce supplier isolation: suppliers never see competing quotes.
      if (options.viewerOrganization.role === "supplier") {
        return q.supplierId === options.viewerOrganization.id;
      }
      return true;
    });
    return structuredClone(quotes);
  }

  return apiRequest<QuotationRecord[]>(
    `/rfqs/${encodeURIComponent(options.rfqId)}/quotes`,
    {
      method: "GET",
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function submitOrReviseQuotation(options: {
  rfqId: string;
  input: SubmitQuotationInput;
  supplierOrg: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<QuotationRecord> {
  if (getApiMode() === "mock") {
    const store = readMockStore();
    const rfq = store.rfqs.find((r) => r.id === options.rfqId);
    if (!rfq) throw new Error("RFQ not found.");
    if (rfq.status === "closed" || rfq.status === "cancelled" || rfq.status === "draft") {
      throw new Error(`Cannot submit quotation when RFQ is '${rfq.status}'.`);
    }
    const invited = rfq.invitedSuppliers.find(
      (s) => s.supplierId === options.supplierOrg.id,
    );
    if (!invited) {
      throw new Error("Unauthorized: supplier is not invited to this RFQ.");
    }

    const existingIndex = store.quotations.findIndex(
      (q) =>
        q.rfqId === options.rfqId &&
        q.supplierId === options.supplierOrg.id &&
        q.status !== "withdrawn",
    );
    const nowIso = new Date().toISOString();
    const nextStatus = options.input.saveAsDraft
      ? "draft"
      : existingIndex >= 0
        ? "revised"
        : "submitted";

    if (existingIndex >= 0) {
      const prev = store.quotations[existingIndex];
      if (prev.status === "accepted") {
        throw new Error("Accepted quotation cannot be modified.");
      }
      const updated: QuotationRecord = {
        ...prev,
        ...options.input,
        revision: prev.revision + 1,
        status: nextStatus,
        updatedAtIso: nowIso,
      };
      store.quotations[existingIndex] = updated;
      if (!options.input.saveAsDraft) {
        invited.responded = true;
        if (rfq.status === "published") rfq.status = "evaluating";
      }
      rfq.quoteCount = store.quotations.filter(
        (q) => q.rfqId === rfq.id && q.status !== "draft" && q.status !== "withdrawn",
      ).length;
      rfq.updatedAtIso = nowIso;
      writeMockStore(store);
      return structuredClone(updated);
    }

    const created: QuotationRecord = {
      id: `quote-${Date.now()}`,
      rfqId: options.rfqId,
      supplierId: options.supplierOrg.id,
      supplierName: options.supplierOrg.name,
      revision: 1,
      status: nextStatus,
      quantity: options.input.quantity,
      unit: options.input.unit,
      unitPrice: options.input.unitPrice,
      currency: options.input.currency,
      incoterm: options.input.incoterm,
      namedPlace: options.input.namedPlace,
      freightIncluded: options.input.freightIncluded,
      freightCharge: options.input.freightCharge,
      insuranceIncluded: options.input.insuranceIncluded,
      insuranceCharge: options.input.insuranceCharge,
      otherCharges: options.input.otherCharges,
      productionLeadDays: options.input.productionLeadDays,
      estimatedDeliveryDays: options.input.estimatedDeliveryDays,
      paymentTerms: options.input.paymentTerms,
      validityDate: options.input.validityDate,
      commercialNotes: options.input.commercialNotes,
      provenance: "DEMO DATA",
      submittedAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    store.quotations.push(created);
    if (!options.input.saveAsDraft) {
      invited.responded = true;
      if (rfq.status === "published") rfq.status = "evaluating";
    }
    rfq.quoteCount = store.quotations.filter(
      (q) => q.rfqId === rfq.id && q.status !== "draft" && q.status !== "withdrawn",
    ).length;
    rfq.updatedAtIso = nowIso;
    writeMockStore(store);
    return structuredClone(created);
  }

  return apiRequest<QuotationRecord>(
    `/rfqs/${encodeURIComponent(options.rfqId)}/quotes`,
    {
      method: "POST",
      body: options.input,
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function fetchQuoteComparison(options: {
  rfqId: string;
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<QuoteComparisonRow[]> {
  if (getApiMode() === "mock") {
    if (options.viewerOrganization.role === "supplier") {
      throw new Error(
        "Unauthorized: Suppliers cannot access buyer quotation comparison.",
      );
    }
    const store = readMockStore();
    const rfq = store.rfqs.find((r) => r.id === options.rfqId);
    if (!rfq) throw new Error("RFQ not found.");
    const quotes = store.quotations.filter(
      (q) => q.rfqId === options.rfqId && q.status !== "draft",
    );
    return buildMockComparisonRows(rfq, quotes);
  }

  return apiRequest<QuoteComparisonRow[]>(
    `/rfqs/${encodeURIComponent(options.rfqId)}/quotes/compare`,
    {
      method: "GET",
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function fetchNegotiationMessages(options: {
  rfqId: string;
  quotationId: string;
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<NegotiationMessage[]> {
  if (getApiMode() === "mock") {
    const store = readMockStore();
    const quote = store.quotations.find((q) => q.id === options.quotationId);
    if (!quote) throw new Error("Quotation not found.");
    if (
      options.viewerOrganization.role === "supplier" &&
      quote.supplierId !== options.viewerOrganization.id
    ) {
      throw new Error("Unauthorized: Cannot read competing supplier messages.");
    }
    return structuredClone(
      store.messages.filter(
        (m) =>
          m.rfqId === options.rfqId && m.quotationId === options.quotationId,
      ),
    );
  }

  return apiRequest<NegotiationMessage[]>(
    `/rfqs/${encodeURIComponent(options.rfqId)}/quotes/${encodeURIComponent(options.quotationId)}/messages`,
    {
      method: "GET",
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function postNegotiationMessage(options: {
  rfqId: string;
  input: CreateNegotiationMessageInput;
  senderOrg: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<NegotiationMessage> {
  if (getApiMode() === "mock") {
    const store = readMockStore();
    const rfq = store.rfqs.find((r) => r.id === options.rfqId);
    const quote = store.quotations.find(
      (q) => q.id === options.input.quotationId,
    );
    if (!rfq || !quote) throw new Error("RFQ or quotation not found.");
    if (rfq.status === "closed" || rfq.status === "cancelled") {
      throw new Error("Negotiation is closed for this RFQ.");
    }
    const msg: NegotiationMessage = {
      id: `msg-${Date.now()}`,
      rfqId: options.rfqId,
      quotationId: options.input.quotationId,
      senderOrgId: options.senderOrg.id,
      senderOrgName: options.senderOrg.name,
      senderRole: options.senderOrg.role === "supplier" ? "supplier" : "buyer",
      messageType: options.input.messageType,
      body: options.input.body,
      proposedUnitPrice: options.input.proposedUnitPrice,
      proposedLeadDays: options.input.proposedLeadDays,
      proposedIncoterm: options.input.proposedIncoterm,
      createdAtIso: new Date().toISOString(),
    };
    store.messages.push(msg);
    writeMockStore(store);
    return structuredClone(msg);
  }

  return apiRequest<NegotiationMessage>(
    `/rfqs/${encodeURIComponent(options.rfqId)}/quotes/${encodeURIComponent(options.input.quotationId)}/messages`,
    {
      method: "POST",
      body: options.input,
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function acceptQuotation(options: {
  rfqId: string;
  quotationId: string;
  buyerOrg: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<QuoteAcceptanceResult> {
  if (getApiMode() === "mock") {
    const store = readMockStore();
    const rfq = store.rfqs.find((r) => r.id === options.rfqId);
    const quote = store.quotations.find((q) => q.id === options.quotationId);
    if (!rfq || !quote) throw new Error("RFQ or quotation not found.");
    if (rfq.buyerOrgId !== options.buyerOrg.id) {
      throw new Error("Unauthorized: only the owning buyer can accept a quote.");
    }
    if (rfq.acceptedQuoteId && rfq.resultingOrderRef) {
      throw new Error(
        `A quotation has already been accepted (${rfq.resultingOrderRef}). Duplicate acceptance blocked.`,
      );
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    if (quote.validityDate < todayStr) {
      throw new Error("Expired quotation cannot be accepted.");
    }
    if (quote.status !== "submitted" && quote.status !== "revised") {
      throw new Error(
        `Quotation in status '${quote.status}' cannot be accepted.`,
      );
    }
    const nowIso = new Date().toISOString();
    const createdOrder = createOrderFromAcceptedQuotation(rfq, quote);
    quote.status = "accepted";
    quote.updatedAtIso = nowIso;
    rfq.status = "closed";
    rfq.acceptedQuoteId = quote.id;
    rfq.resultingOrderRef = createdOrder.reference;
    rfq.updatedAtIso = nowIso;
    writeMockStore(store);

    return {
      orderReference: createdOrder.reference,
      orderId: createdOrder.id,
      rfqId: rfq.id,
      quotationId: quote.id,
      acceptedRevision: quote.revision,
      acceptedAtIso: nowIso,
      status: "created",
      provenance: "DEMO DATA",
    };
  }

  return apiRequest<QuoteAcceptanceResult>(
    `/quotes/${encodeURIComponent(options.quotationId)}/accept`,
    {
      method: "POST",
      body: { rfq_id: options.rfqId },
      token: options.token,
      signal: options.signal,
    },
  );
}
