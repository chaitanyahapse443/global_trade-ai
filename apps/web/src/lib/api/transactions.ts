import { apiRequest, getApiMode } from "@/lib/api/client";
import {
  formatMinorUnits,
  INITIAL_TRANSACTION_STORE,
  type MockTransactionStore,
} from "@/lib/fixtures/transactions";
import type {
  DocumentReviewStatus,
  OrderComplianceRecord,
  OrderRecord,
  OrderStatus,
  OrganizationSummary,
  QuotationRecord,
  RfqRecord,
  SandboxSettlementRecord,
  ShipmentRecord,
} from "@/lib/types/platform";

const TX_STORE_KEY = "tradesphere_phase5_tx_store";
let inMemoryTxStore: MockTransactionStore | null = null;

function readTxStore(): MockTransactionStore {
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(TX_STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MockTransactionStore;
        inMemoryTxStore = parsed;
        return parsed;
      }
    } catch {
      // Fallback to in-memory store.
    }
  }
  if (!inMemoryTxStore) {
    inMemoryTxStore = structuredClone(INITIAL_TRANSACTION_STORE);
  }
  return inMemoryTxStore;
}

function writeTxStore(store: MockTransactionStore): void {
  inMemoryTxStore = store;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(TX_STORE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota issues.
    }
  }
}

function canAccessOrder(
  record: { buyerOrgId: string; supplierOrgId: string },
  org: OrganizationSummary,
): boolean {
  if (org.role === "admin") return true;
  if (org.role === "buyer") return record.buyerOrgId === org.id;
  return record.supplierOrgId === org.id;
}

/**
 * Atomically creates linked Order, Compliance, Shipment, and Sandbox Settlement
 * records when a quotation is accepted in mock mode.
 */
export function createOrderFromAcceptedQuotation(
  rfq: RfqRecord,
  quote: QuotationRecord,
): OrderRecord {
  const store = readTxStore();
  const existing = store.orders.find(
    (o) => o.sourceRfqId === rfq.id && o.acceptedQuotationId === quote.id,
  );
  if (existing) return structuredClone(existing);

  const nowIso = new Date().toISOString();
  const seq = store.orders.length + 1;
  const orderId = `ord-${Date.now()}`;
  const orderRef = `ORD-2026-${String(seq).padStart(3, "0")}`;
  const complianceId = `comp-${Date.now()}`;
  const shipmentId = `shp-${Date.now()}`;
  const settlementId = `set-${Date.now()}`;

  const unitMinor = Math.round(Number(quote.unitPrice) * 100);
  const agreedAmountMinorUnits = unitMinor * quote.quantity;
  const agreedTotalAmount = (agreedAmountMinorUnits / 100).toFixed(2);

  const m1Minor = Math.round(agreedAmountMinorUnits * 0.3);
  const m2Minor = Math.round(agreedAmountMinorUnits * 0.5);
  const m3Minor = agreedAmountMinorUnits - m1Minor - m2Minor;

  const order: OrderRecord = {
    id: orderId,
    reference: orderRef,
    sourceRfqId: rfq.id,
    sourceRfqReference: rfq.reference,
    acceptedQuotationId: quote.id,
    acceptedRevision: quote.revision,
    buyerOrgId: rfq.buyerOrgId,
    buyerOrgName: rfq.buyerOrgName,
    buyerCountryCode: rfq.destinationCountryCode,
    destinationCountryCode: rfq.destinationCountryCode,
    supplierOrgId: quote.supplierId,
    supplierOrgName: quote.supplierName,
    supplierCountryCode: rfq.originCountryCode,
    productId: rfq.productId,
    productName: rfq.productName,
    quantity: quote.quantity,
    unit: quote.unit,
    agreedUnitPrice: quote.unitPrice,
    agreedTotalAmount,
    agreedAmountMinorUnits,
    currency: quote.currency,
    incoterm: quote.incoterm,
    namedPlace: quote.namedPlace,
    deliveryDeadline: rfq.requiredDeliveryDate,
    paymentTerms: quote.paymentTerms,
    status: "confirmed",
    exceptionSummary: null,
    timeline: [
      {
        id: "tl-1",
        status: "confirmed",
        label: "Order Confirmed",
        timestampIso: nowIso,
        detail: `Created from ${rfq.reference} / Quote Rev #${quote.revision}.`,
        completed: true,
      },
      {
        id: "tl-2",
        status: "in_production",
        label: "In Production",
        timestampIso: null,
        detail: "Supplier production start pending.",
        completed: false,
      },
      {
        id: "tl-3",
        status: "ready_for_shipment",
        label: "Ready for Shipment",
        timestampIso: null,
        detail: "Pending export documents and booking.",
        completed: false,
      },
      {
        id: "tl-4",
        status: "shipped",
        label: "Shipped",
        timestampIso: null,
        detail: "Awaiting dispatch.",
        completed: false,
      },
      {
        id: "tl-5",
        status: "delivered",
        label: "Delivered",
        timestampIso: null,
        detail: `Arrival at ${quote.namedPlace}.`,
        completed: false,
      },
      {
        id: "tl-6",
        status: "completed",
        label: "Completed",
        timestampIso: null,
        detail: "Order closure after settlement.",
        completed: false,
      },
    ],
    complianceId,
    shipmentId,
    settlementId,
    provenance: "DEMO DATA",
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  const compliance: OrderComplianceRecord = {
    id: complianceId,
    orderId,
    orderReference: orderRef,
    buyerOrgId: rfq.buyerOrgId,
    supplierOrgId: quote.supplierId,
    buyerOrgName: rfq.buyerOrgName,
    supplierOrgName: quote.supplierName,
    productName: rfq.productName,
    hsCodeCandidate: null,
    hsCodeConfirmed: false,
    overallStatus: "review_required",
    checks: [
      {
        id: "chk-1",
        name: "Organization verification (Demo)",
        status: "reviewed",
        detail: "Demo organization profiles linked.",
        source: "TradeSphere Demo Registry",
        checkedAtIso: nowIso,
      },
      {
        id: "chk-2",
        name: "Sanctions screening",
        status: "not_checked",
        detail: "Screening not yet executed.",
        source: "Compliance Engine (Unavailable)",
        checkedAtIso: null,
      },
    ],
    missingInformation: [
      "Commercial Invoice not yet uploaded",
      "Packing List not yet uploaded",
      "Bill of Lading / Air Waybill not yet uploaded",
    ],
    unresolvedRisks: ["Sanctions & export restriction checks are not_checked."],
    documents: [
      {
        id: `doc-${Date.now()}-ci`,
        orderId,
        documentType: "Commercial Invoice",
        requirement: "required",
        version: 0,
        fileName: null,
        submittedBy: null,
        submittedAtIso: null,
        reviewStatus: "missing",
        reviewerNotes: null,
        evidenceRef: null,
      },
      {
        id: `doc-${Date.now()}-pl`,
        orderId,
        documentType: "Packing List",
        requirement: "required",
        version: 0,
        fileName: null,
        submittedBy: null,
        submittedAtIso: null,
        reviewStatus: "missing",
        reviewerNotes: null,
        evidenceRef: null,
      },
      {
        id: `doc-${Date.now()}-bl`,
        orderId,
        documentType: "Bill of Lading / Air Waybill",
        requirement: "required",
        version: 0,
        fileName: null,
        submittedBy: null,
        submittedAtIso: null,
        reviewStatus: "missing",
        reviewerNotes: null,
        evidenceRef: null,
      },
    ],
    provenance: "DEMO DATA",
    updatedAtIso: nowIso,
  };

  const shipment: ShipmentRecord = {
    id: shipmentId,
    reference: `SHP-2026-${String(seq).padStart(3, "0")}`,
    orderId,
    orderReference: orderRef,
    buyerOrgId: rfq.buyerOrgId,
    supplierOrgId: quote.supplierId,
    carrierName: null,
    trackingReference: null,
    transportMode: "Sea / Air Freight (Pending booking)",
    originLocation: `${rfq.originCountryCode} Origin`,
    transshipmentLocation: null,
    destinationLocation: `${rfq.destinationNamedPlace} (${rfq.destinationCountryCode})`,
    estimatedDepartureIso: rfq.requiredDeliveryDate,
    actualDepartureIso: null,
    estimatedArrivalIso: rfq.requiredDeliveryDate,
    actualArrivalIso: null,
    status: "not_shipped",
    hasException: false,
    exceptionDetail: null,
    isStale: false,
    events: [
      {
        id: `ev-${Date.now()}`,
        eventType: "Shipment record initialized",
        location: "TradeSphere",
        timestampIso: nowIso,
        source: "TradeSphere",
        isActual: true,
        detail: `Initialized from confirmed order ${orderRef}.`,
      },
    ],
    lastUpdatedIso: nowIso,
    provenance: "SIMULATED",
  };

  const settlement: SandboxSettlementRecord = {
    id: settlementId,
    orderId,
    orderReference: orderRef,
    buyerOrgId: rfq.buyerOrgId,
    supplierOrgId: quote.supplierId,
    buyerOrgName: rfq.buyerOrgName,
    supplierOrgName: quote.supplierName,
    currency: quote.currency,
    agreedAmountMinorUnits,
    simulatedFundedMinorUnits: 0,
    simulatedReleasedMinorUnits: 0,
    hasActiveDispute: false,
    disputeReason: null,
    hasActiveHold: false,
    holdReason: null,
    milestones: [
      {
        id: `ms-${Date.now()}-1`,
        sequence: 1,
        title: "Order confirmation",
        percentage: 30,
        amountMinorUnits: m1Minor,
        amountFormatted: formatMinorUnits(m1Minor, quote.currency),
        currency: quote.currency,
        requiredEvidence: "Agreed terms & accepted Commercial Invoice",
        evidenceAvailable: false,
        evidenceLabel: null,
        prerequisiteMet: true,
        prerequisiteLabel: "Order confirmed",
        approvalState: "pending",
        releaseState: "pending",
        approverName: null,
        approvedAtIso: null,
        releasedAtIso: null,
        blockReason: "Simulated funding not confirmed & Commercial Invoice missing.",
      },
      {
        id: `ms-${Date.now()}-2`,
        sequence: 2,
        title: "Shipment evidence",
        percentage: 50,
        amountMinorUnits: m2Minor,
        amountFormatted: formatMinorUnits(m2Minor, quote.currency),
        currency: quote.currency,
        requiredEvidence: "Accepted Bill of Lading / Air Waybill",
        evidenceAvailable: false,
        evidenceLabel: null,
        prerequisiteMet: false,
        prerequisiteLabel: "Milestone 1 released",
        approvalState: "pending",
        releaseState: "pending",
        approverName: null,
        approvedAtIso: null,
        releasedAtIso: null,
        blockReason: "Milestone 1 must be released first.",
      },
      {
        id: `ms-${Date.now()}-3`,
        sequence: 3,
        title: "Delivery evidence",
        percentage: 20,
        amountMinorUnits: m3Minor,
        amountFormatted: formatMinorUnits(m3Minor, quote.currency),
        currency: quote.currency,
        requiredEvidence: "Delivery confirmation at destination",
        evidenceAvailable: false,
        evidenceLabel: null,
        prerequisiteMet: false,
        prerequisiteLabel: "Milestone 2 released",
        approvalState: "pending",
        releaseState: "pending",
        approverName: null,
        approvedAtIso: null,
        releasedAtIso: null,
        blockReason: "Milestone 2 must be released first.",
      },
    ],
    history: [
      {
        id: `sh-${Date.now()}`,
        timestampIso: nowIso,
        eventType: "Sandbox schedule created",
        amountFormatted: formatMinorUnits(agreedAmountMinorUnits, quote.currency),
        details: "30/50/20 illustrative milestone schedule initialized.",
      },
    ],
    provenance: "SANDBOX",
    updatedAtIso: nowIso,
  };

  store.orders.unshift(order);
  store.compliances.unshift(compliance);
  store.shipments.unshift(shipment);
  store.settlements.unshift(settlement);
  writeTxStore(store);

  return structuredClone(order);
}

/* ---------------- ORDERS ---------------- */

export async function fetchOrders(options: {
  viewerOrganization: OrganizationSummary;
  search?: string;
  status?: OrderStatus | "";
  token?: string;
  signal?: AbortSignal;
}): Promise<OrderRecord[]> {
  if (getApiMode() === "mock") {
    const store = readTxStore();
    const q = options.search?.trim().toLowerCase() ?? "";
    const filtered = store.orders.filter((ord) => {
      if (!canAccessOrder(ord, options.viewerOrganization)) return false;
      if (options.status && ord.status !== options.status) return false;
      if (q) {
        const hay = [
          ord.reference,
          ord.productName,
          ord.buyerOrgName,
          ord.supplierOrgName,
          ord.namedPlace,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return structuredClone(filtered);
  }

  return apiRequest<OrderRecord[]>("/orders", {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}

export async function fetchOrderById(options: {
  id: string;
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<OrderRecord> {
  if (getApiMode() === "mock") {
    const store = readTxStore();
    const order = store.orders.find((o) => o.id === options.id);
    if (!order) throw new Error("Order not found.");
    if (!canAccessOrder(order, options.viewerOrganization)) {
      throw new Error("Unauthorized: Order belongs to another organization.");
    }
    return structuredClone(order);
  }

  return apiRequest<OrderRecord>(`/orders/${encodeURIComponent(options.id)}`, {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}

const VALID_ORDER_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  confirmed: ["in_production"],
  in_production: ["ready_for_shipment"],
  ready_for_shipment: ["shipped"],
  shipped: ["delivered"],
  delivered: ["completed"],
};

const SUPPLIER_ORDER_STEPS: OrderStatus[] = [
  "in_production",
  "ready_for_shipment",
  "shipped",
];

export async function advanceOrderStatus(options: {
  orderId: string;
  nextStatus: OrderStatus;
  actorOrg: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<OrderRecord> {
  if (getApiMode() === "mock") {
    const store = readTxStore();
    const order = store.orders.find((o) => o.id === options.orderId);
    if (!order) throw new Error("Order not found.");
    if (!canAccessOrder(order, options.actorOrg)) {
      throw new Error("Unauthorized to update this order.");
    }
    const allowed = VALID_ORDER_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(options.nextStatus)) {
      throw new Error(
        `Invalid order transition from '${order.status}' to '${options.nextStatus}'.`,
      );
    }

    const isSupplierStep = SUPPLIER_ORDER_STEPS.includes(options.nextStatus);
    if (
      isSupplierStep &&
      options.actorOrg.role !== "supplier" &&
      options.actorOrg.role !== "admin"
    ) {
      throw new Error(
        "Unauthorized: Only the assigned supplier or an administrator can advance production/shipment dispatch.",
      );
    }
    if (
      !isSupplierStep &&
      options.actorOrg.role !== "buyer" &&
      options.actorOrg.role !== "admin"
    ) {
      throw new Error(
        "Unauthorized: Only the buyer or an administrator can confirm delivery/completion.",
      );
    }

    const comp = store.compliances.find((c) => c.orderId === order.id);
    if (options.nextStatus === "ready_for_shipment" && comp) {
      const ciAccepted = comp.documents.some(
        (d) =>
          d.documentType.toLowerCase().includes("commercial invoice") &&
          d.reviewStatus === "accepted",
      );
      const plAccepted = comp.documents.some(
        (d) =>
          d.documentType.toLowerCase().includes("packing list") &&
          d.reviewStatus === "accepted",
      );
      if (!ciAccepted || !plAccepted) {
        throw new Error(
          "Readiness check failed: Commercial Invoice and Packing List must be accepted before marking Ready for Shipment.",
        );
      }
    }
    if (options.nextStatus === "delivered" && comp) {
      const blAccepted = comp.documents.some(
        (d) =>
          d.documentType.toLowerCase().includes("bill of lading") &&
          d.reviewStatus === "accepted",
      );
      if (!blAccepted) {
        throw new Error(
          "Delivery confirmation blocked: Accepted Bill of Lading is required before marking Delivered.",
        );
      }
    }
    const nowIso = new Date().toISOString();
    order.status = options.nextStatus;
    order.updatedAtIso = nowIso;
    order.timeline = order.timeline.map((step) =>
      step.status === options.nextStatus
        ? { ...step, completed: true, timestampIso: nowIso }
        : step,
    );

    // Sync simulated shipment state when shipped or delivered
    const shipment = store.shipments.find((s) => s.orderId === order.id);
    if (shipment && options.nextStatus === "shipped") {
      shipment.status = "in_transit";
      shipment.actualDepartureIso = nowIso;
      shipment.lastUpdatedIso = nowIso;
      shipment.events.unshift({
        id: `ev-${Date.now()}`,
        eventType: "Departed origin (Simulated)",
        location: shipment.originLocation,
        timestampIso: nowIso,
        source: "Simulated Carrier",
        isActual: false,
        detail: "Order marked shipped; simulated carrier transit started.",
      });
    } else if (shipment && options.nextStatus === "delivered") {
      shipment.status = "delivered";
      shipment.actualArrivalIso = nowIso;
      shipment.lastUpdatedIso = nowIso;
      shipment.events.unshift({
        id: `ev-${Date.now()}`,
        eventType: "Delivered at destination (Simulated)",
        location: shipment.destinationLocation,
        timestampIso: nowIso,
        source: "Partner update",
        isActual: false,
        detail: "Simulated delivery proof recorded.",
      });
    }

    writeTxStore(store);
    return structuredClone(order);
  }

  return apiRequest<OrderRecord>(
    `/orders/${encodeURIComponent(options.orderId)}`,
    {
      method: "PATCH",
      body: { status: options.nextStatus },
      token: options.token,
      signal: options.signal,
    },
  );
}

/* ---------------- COMPLIANCE & DOCUMENTS ---------------- */

export async function fetchOrderCompliances(options: {
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<OrderComplianceRecord[]> {
  if (getApiMode() === "mock") {
    const store = readTxStore();
    return structuredClone(
      store.compliances.filter((c) => canAccessOrder(c, options.viewerOrganization)),
    );
  }

  return apiRequest<OrderComplianceRecord[]>("/compliance", {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}

export async function submitTradeDocumentMetadata(options: {
  orderId: string;
  documentId: string;
  fileName: string;
  actorOrg: OrganizationSummary;
  token?: string;
}): Promise<OrderComplianceRecord> {
  if (getApiMode() === "mock") {
    const store = readTxStore();
    const comp = store.compliances.find((c) => c.orderId === options.orderId);
    if (!comp) throw new Error("Compliance record not found.");
    if (!canAccessOrder(comp, options.actorOrg)) {
      throw new Error("Unauthorized to submit documents for this order.");
    }
    const doc = comp.documents.find((d) => d.id === options.documentId);
    if (!doc) throw new Error("Document checklist item not found.");

    const nowIso = new Date().toISOString();
    doc.version += 1;
    doc.fileName = options.fileName;
    doc.submittedBy = options.actorOrg.name;
    doc.submittedAtIso = nowIso;
    doc.reviewStatus = "submitted";
    doc.evidenceRef = `DEMO-SHA256-${doc.version}-${Date.now().toString().slice(-4)}`;
    comp.overallStatus = "review_required";
    comp.updatedAtIso = nowIso;

    // Revalidate settlement milestones: replacing an approved document revokes
    // un-released milestone evidence eligibility until re-reviewed.
    const settlement = store.settlements.find((s) => s.orderId === options.orderId);
    if (settlement) {
      for (const ms of settlement.milestones) {
        if (ms.releaseState === "released_simulated") continue;
        const isCi =
          ms.sequence === 1 &&
          doc.documentType.toLowerCase().includes("commercial invoice");
        const isBl =
          ms.sequence === 2 &&
          doc.documentType.toLowerCase().includes("bill of lading");
        if (isCi || isBl) {
          ms.evidenceAvailable = false;
          ms.evidenceLabel = null;
          ms.approvalState = "pending";
          ms.releaseState = "pending";
          ms.approverName = null;
          ms.approvedAtIso = null;
          ms.blockReason = `${doc.documentType} replaced (v${doc.version}); re-review required.`;
        }
      }
    }

    writeTxStore(store);
    return structuredClone(comp);
  }

  return apiRequest<OrderComplianceRecord>(
    `/orders/${encodeURIComponent(options.orderId)}/documents`,
    {
      method: "POST",
      body: { document_id: options.documentId, file_name: options.fileName },
      token: options.token,
    },
  );
}

export async function reviewTradeDocument(options: {
  orderId: string;
  documentId: string;
  reviewStatus: Extract<DocumentReviewStatus, "accepted" | "changes_requested">;
  reviewerNotes: string;
  actorOrg: OrganizationSummary;
  token?: string;
}): Promise<OrderComplianceRecord> {
  if (getApiMode() === "mock") {
    if (options.actorOrg.role === "supplier") {
      throw new Error(
        "Unauthorized: Suppliers cannot review/approve their own trade documents.",
      );
    }
    const store = readTxStore();
    const comp = store.compliances.find((c) => c.orderId === options.orderId);
    if (!comp) throw new Error("Compliance record not found.");
    const doc = comp.documents.find((d) => d.id === options.documentId);
    if (!doc || doc.reviewStatus === "missing") {
      throw new Error("Cannot review a missing document.");
    }

    const nowIso = new Date().toISOString();
    doc.reviewStatus = options.reviewStatus;
    doc.reviewerNotes = options.reviewerNotes || null;

    // Recompute missing required docs & update settlement evidence readiness
    const missingReq = comp.documents.filter(
      (d) => d.requirement === "required" && d.reviewStatus !== "accepted",
    );
    comp.missingInformation = missingReq.map(
      (d) => `${d.documentType} (${d.reviewStatus})`,
    );
    comp.overallStatus =
      missingReq.length === 0 &&
      comp.checks.every((chk) => chk.status === "reviewed")
        ? "reviewed"
        : "review_required";
    comp.updatedAtIso = nowIso;

    // Update milestone evidence flags if Commercial Invoice or B/L accepted
    const settlement = store.settlements.find((s) => s.orderId === options.orderId);
    if (settlement) {
      for (const ms of settlement.milestones) {
        if (
          ms.sequence === 1 &&
          doc.documentType.toLowerCase().includes("commercial invoice") &&
          options.reviewStatus === "accepted"
        ) {
          ms.evidenceAvailable = true;
          ms.evidenceLabel = doc.fileName;
          ms.blockReason = null;
        }
        if (
          ms.sequence === 2 &&
          doc.documentType.toLowerCase().includes("bill of lading") &&
          options.reviewStatus === "accepted"
        ) {
          ms.evidenceAvailable = true;
          ms.evidenceLabel = doc.fileName;
          ms.blockReason = null;
        }
      }
    }

    writeTxStore(store);
    return structuredClone(comp);
  }

  return apiRequest<OrderComplianceRecord>(
    `/orders/${encodeURIComponent(options.orderId)}/compliance`,
    {
      method: "PATCH",
      body: {
        document_id: options.documentId,
        review_status: options.reviewStatus,
        reviewer_notes: options.reviewerNotes,
      },
      token: options.token,
    },
  );
}

/* ---------------- LOGISTICS ---------------- */

export async function fetchShipments(options: {
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<ShipmentRecord[]> {
  if (getApiMode() === "mock") {
    const store = readTxStore();
    return structuredClone(
      store.shipments.filter((s) => canAccessOrder(s, options.viewerOrganization)),
    );
  }

  return apiRequest<ShipmentRecord[]>("/shipments", {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}

export async function fetchShipmentById(options: {
  id: string;
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<ShipmentRecord> {
  if (getApiMode() === "mock") {
    const store = readTxStore();
    const shp = store.shipments.find((s) => s.id === options.id);
    if (!shp) throw new Error("Shipment not found.");
    if (!canAccessOrder(shp, options.viewerOrganization)) {
      throw new Error("Unauthorized: Shipment belongs to another organization.");
    }
    return structuredClone(shp);
  }

  return apiRequest<ShipmentRecord>(
    `/shipments/${encodeURIComponent(options.id)}`,
    {
      method: "GET",
      token: options.token,
      signal: options.signal,
    },
  );
}

/* ---------------- FINANCE & SANDBOX SETTLEMENT ---------------- */

export async function fetchSettlements(options: {
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<SandboxSettlementRecord[]> {
  if (getApiMode() === "mock") {
    const store = readTxStore();
    return structuredClone(
      store.settlements.filter((s) => canAccessOrder(s, options.viewerOrganization)),
    );
  }

  return apiRequest<SandboxSettlementRecord[]>("/settlements", {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}

export async function fetchSettlementById(options: {
  id: string;
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<SandboxSettlementRecord> {
  if (getApiMode() === "mock") {
    const store = readTxStore();
    const set = store.settlements.find(
      (s) => s.id === options.id || s.orderId === options.id,
    );
    if (!set) throw new Error("Settlement record not found.");
    if (!canAccessOrder(set, options.viewerOrganization)) {
      throw new Error("Unauthorized: Settlement belongs to another organization.");
    }
    return structuredClone(set);
  }

  return apiRequest<SandboxSettlementRecord>(
    `/orders/${encodeURIComponent(options.id)}/settlement`,
    {
      method: "GET",
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function simulateFunding(options: {
  settlementId: string;
  actorOrg: OrganizationSummary;
}): Promise<SandboxSettlementRecord> {
  if (options.actorOrg.role === "supplier") {
    throw new Error("Unauthorized: Only buyer or admin can simulate funding.");
  }
  const store = readTxStore();
  const set = store.settlements.find((s) => s.id === options.settlementId);
  if (!set) throw new Error("Settlement not found.");

  const nowIso = new Date().toISOString();
  set.simulatedFundedMinorUnits = set.agreedAmountMinorUnits;
  set.history.unshift({
    id: `sh-${Date.now()}`,
    timestampIso: nowIso,
    eventType: "Simulated funding recorded",
    amountFormatted: formatMinorUnits(set.agreedAmountMinorUnits, set.currency),
    details: "Full agreed amount funded in sandbox ledger (no real money).",
  });
  set.updatedAtIso = nowIso;
  writeTxStore(store);
  return structuredClone(set);
}

export async function approveSettlementMilestone(options: {
  settlementId: string;
  milestoneId: string;
  actorName: string;
  actorOrg: OrganizationSummary;
  token?: string;
}): Promise<SandboxSettlementRecord> {
  if (getApiMode() === "mock") {
    if (options.actorOrg.role === "supplier") {
      throw new Error(
        "Unauthorized: Suppliers cannot approve settlement releases.",
      );
    }
    const store = readTxStore();
    const set = store.settlements.find((s) => s.id === options.settlementId);
    if (!set) throw new Error("Settlement not found.");
    if (set.hasActiveDispute) {
      throw new Error("Cannot approve milestone while a dispute is active.");
    }
    if (set.hasActiveHold) {
      throw new Error("Cannot approve milestone while a hold is active.");
    }
    const ms = set.milestones.find((m) => m.id === options.milestoneId);
    if (!ms) throw new Error("Milestone not found.");
    if (!ms.prerequisiteMet) {
      throw new Error(`Prerequisite not met: ${ms.prerequisiteLabel}`);
    }
    if (!ms.evidenceAvailable) {
      throw new Error(`Missing required evidence: ${ms.requiredEvidence}`);
    }
    const nowIso = new Date().toISOString();
    ms.approvalState = "approved";
    ms.releaseState = "approved";
    ms.approverName = options.actorName;
    ms.approvedAtIso = nowIso;
    ms.blockReason = null;
    set.history.unshift({
      id: `sh-${Date.now()}`,
      timestampIso: nowIso,
      eventType: "Human approval recorded",
      amountFormatted: ms.amountFormatted,
      details: `Milestone ${ms.sequence} (${ms.title}) approved by ${options.actorName}.`,
    });
    set.updatedAtIso = nowIso;
    writeTxStore(store);
    return structuredClone(set);
  }

  return apiRequest<SandboxSettlementRecord>(
    `/orders/${encodeURIComponent(options.settlementId)}/settlement/milestones/${encodeURIComponent(options.milestoneId)}/approve`,
    {
      method: "POST",
      token: options.token,
    },
  );
}

export async function simulateMilestoneRelease(options: {
  settlementId: string;
  milestoneId: string;
  actorOrg: OrganizationSummary;
  token?: string;
}): Promise<SandboxSettlementRecord> {
  if (getApiMode() === "mock") {
    if (options.actorOrg.role === "supplier") {
      throw new Error(
        "Unauthorized: Suppliers cannot trigger simulated releases.",
      );
    }
    const store = readTxStore();
    const set = store.settlements.find((s) => s.id === options.settlementId);
    if (!set) throw new Error("Settlement not found.");
    if (set.hasActiveDispute || set.hasActiveHold) {
      throw new Error("Settlement is frozen by an active dispute or hold.");
    }
    const ms = set.milestones.find((m) => m.id === options.milestoneId);
    if (!ms) throw new Error("Milestone not found.");
    if (ms.releaseState === "released_simulated") {
      throw new Error("Duplicate release rejected: milestone already released.");
    }
    if (ms.approvalState !== "approved") {
      throw new Error("Human approval is required before simulated release.");
    }
    if (
      set.simulatedReleasedMinorUnits + ms.amountMinorUnits >
      set.simulatedFundedMinorUnits
    ) {
      throw new Error(
        "Insufficient simulated funding for this milestone release.",
      );
    }

    const nowIso = new Date().toISOString();
    ms.releaseState = "released_simulated";
    ms.releasedAtIso = nowIso;
    set.simulatedReleasedMinorUnits += ms.amountMinorUnits;

    // Unlock next milestone prerequisite
    const nextMs = set.milestones.find((m) => m.sequence === ms.sequence + 1);
    if (nextMs) {
      nextMs.prerequisiteMet = true;
    }

    set.history.unshift({
      id: `sh-${Date.now()}`,
      timestampIso: nowIso,
      eventType: "Simulated milestone release",
      amountFormatted: ms.amountFormatted,
      details: `Milestone ${ms.sequence} (${ms.title}) released in sandbox ledger.`,
    });
    set.updatedAtIso = nowIso;
    writeTxStore(store);
    return structuredClone(set);
  }

  return apiRequest<SandboxSettlementRecord>(
    `/orders/${encodeURIComponent(options.settlementId)}/settlement/milestones/${encodeURIComponent(options.milestoneId)}/simulate-release`,
    {
      method: "POST",
      token: options.token,
    },
  );
}

export async function toggleSettlementFreeze(options: {
  settlementId: string;
  kind: "dispute" | "hold";
  reason: string;
  actorOrg: OrganizationSummary;
}): Promise<SandboxSettlementRecord> {
  if (options.actorOrg.role === "supplier" && options.kind === "hold") {
    throw new Error("Unauthorized to place administrative hold.");
  }
  const store = readTxStore();
  const set = store.settlements.find((s) => s.id === options.settlementId);
  if (!set) throw new Error("Settlement not found.");

  const nowIso = new Date().toISOString();
  if (options.kind === "dispute") {
    set.hasActiveDispute = !set.hasActiveDispute;
    set.disputeReason = set.hasActiveDispute
      ? options.reason || "Dispute raised for review"
      : null;
  } else {
    set.hasActiveHold = !set.hasActiveHold;
    set.holdReason = set.hasActiveHold
      ? options.reason || "Administrative hold placed"
      : null;
  }
  set.history.unshift({
    id: `sh-${Date.now()}`,
    timestampIso: nowIso,
    eventType:
      options.kind === "dispute"
        ? set.hasActiveDispute
          ? "Dispute raised"
          : "Dispute resolved"
        : set.hasActiveHold
          ? "Hold placed"
          : "Hold lifted",
    amountFormatted: null,
    details: options.reason || "Status updated by authorized user.",
  });
  set.updatedAtIso = nowIso;
  writeTxStore(store);
  return structuredClone(set);
}
