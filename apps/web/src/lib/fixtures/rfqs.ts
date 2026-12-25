import type {
  NegotiationMessage,
  QuotationRecord,
  QuoteComparisonRow,
  RfqRecord,
} from "@/lib/types/platform";

export interface MockProcurementStore {
  rfqs: RfqRecord[];
  quotations: QuotationRecord[];
  messages: NegotiationMessage[];
}

/**
 * Centralized Phase 04 synthetic RFQ, Quotation, and Negotiation fixtures.
 * All monetary figures, dates, and comparisons are explicitly synthetic/simulated.
 */
export const INITIAL_PROCUREMENT_STORE: MockProcurementStore = {
  rfqs: [
    {
      id: "rfq-2026-001",
      reference: "RFQ-2026-001",
      buyerOrgId: "mock-org-nbk-trading",
      buyerOrgName: "NBK Trading Co. Ltd.",
      productId: "prod-cotton-tshirt-180gsm",
      productName: "Combed Cotton Crew-Neck T-Shirts (180 GSM)",
      requirementDescription:
        "100% combed ring-spun cotton crew-neck T-shirts in assorted sizes (S–XXL), reactive dyed.",
      quantity: 10000,
      unit: "pcs",
      specificationsSummary: "180 GSM single jersey • Assorted S–XXL",
      packagingRequirements: "25 pcs/polybag, 100 pcs/5-ply export carton",
      originCountryCode: "IN",
      destinationCountryCode: "DE",
      destinationNamedPlace: "Hamburg",
      requiredDeliveryDate: "2027-02-28",
      preferredCurrency: "USD",
      preferredIncoterm: "CIF",
      preferredIncotermPlace: "Hamburg",
      requestedCertifications: ["OEKO-TEX Standard 100", "ISO 9001:2015"],
      invitedSuppliers: [
        {
          supplierId: "mock-org-deccan-textiles",
          supplierName: "Deccan Textiles Pvt. Ltd.",
          countryCode: "IN",
          countryName: "India",
          responded: false,
        },
        {
          supplierId: "mock-org-gulf-industrial",
          supplierName: "Gulf Industrial Supplies FZCO (Sample)",
          countryCode: "AE",
          countryName: "United Arab Emirates",
          responded: true,
        },
      ],
      submissionDeadline: "2027-01-20",
      additionalRequirements:
        "Pre-shipment inspection report required prior to dispatch.",
      status: "published",
      quoteCount: 1,
      provenance: "DEMO DATA",
      createdAtIso: "2026-12-20T09:00:00Z",
      updatedAtIso: "2026-12-22T14:30:00Z",
    },
    {
      id: "rfq-2026-002",
      reference: "RFQ-2026-002",
      buyerOrgId: "mock-org-nbk-trading",
      buyerOrgName: "NBK Trading Co. Ltd.",
      productId: "prod-industrial-gate-valve",
      productName: "Forged Carbon Steel Gate Valve DN100 PN40",
      requirementDescription:
        "API 600 flanged gate valves with hydrostatic test certificates.",
      quantity: 40,
      unit: "units",
      specificationsSummary: "DN100 PN40 • ASTM A105",
      packagingRequirements: "ISPM-15 export crates",
      originCountryCode: "AE",
      destinationCountryCode: "AE",
      destinationNamedPlace: "Jebel Ali",
      requiredDeliveryDate: "2027-02-15",
      preferredCurrency: "USD",
      preferredIncoterm: "EXW",
      preferredIncotermPlace: "Jebel Ali",
      requestedCertifications: ["API 600", "EN 10204 3.1 MTC"],
      invitedSuppliers: [
        {
          supplierId: "mock-org-gulf-industrial",
          supplierName: "Gulf Industrial Supplies FZCO (Sample)",
          countryCode: "AE",
          countryName: "United Arab Emirates",
          responded: false,
        },
      ],
      submissionDeadline: "2027-01-18",
      additionalRequirements: "Include 3.1 mill test certificates.",
      status: "draft",
      quoteCount: 0,
      provenance: "DEMO DATA",
      createdAtIso: "2026-12-22T11:00:00Z",
      updatedAtIso: "2026-12-22T11:00:00Z",
    },
  ],
  quotations: [
    {
      id: "quote-sample-gulf-01",
      rfqId: "rfq-2026-001",
      supplierId: "mock-org-gulf-industrial",
      supplierName: "Gulf Industrial Supplies FZCO (Sample)",
      revision: 1,
      status: "submitted",
      quantity: 10000,
      unit: "pcs",
      unitPrice: "2.58",
      currency: "USD",
      incoterm: "CIF",
      namedPlace: "Hamburg",
      freightIncluded: false,
      freightCharge: "1850.00",
      insuranceIncluded: false,
      insuranceCharge: "280.00",
      otherCharges: "320.00",
      productionLeadDays: 24,
      estimatedDeliveryDays: 38,
      paymentTerms: "30% advance / 70% against B/L copy",
      validityDate: "2027-02-10",
      commercialNotes:
        "Consolidated sourcing offer via regional textile partner (Demo).",
      provenance: "DEMO DATA",
      submittedAtIso: "2026-12-22T14:30:00Z",
      updatedAtIso: "2026-12-22T14:30:00Z",
    },
  ],
  messages: [
    {
      id: "msg-init-01",
      rfqId: "rfq-2026-001",
      quotationId: "quote-sample-gulf-01",
      senderOrgId: "mock-org-gulf-industrial",
      senderOrgName: "Gulf Industrial Supplies FZCO (Sample)",
      senderRole: "supplier",
      messageType: "message",
      body: "Initial CIF Hamburg quotation submitted with 38-day total delivery lead time.",
      createdAtIso: "2026-12-22T14:32:00Z",
    },
  ],
};

/**
 * Simulated server-side comparison output for mock mode only.
 * In API mode, Member 3's deterministic Decimal calculation engine supplies these rows.
 */
export function buildMockComparisonRows(
  rfq: RfqRecord,
  quotes: QuotationRecord[],
): QuoteComparisonRow[] {
  const rows: QuoteComparisonRow[] = quotes.map((quote) => {
    const qty = quote.quantity;
    const unitNum = Number(quote.unitPrice);
    const goods = qty * unitNum;

    const missingReasons: string[] = [];
    if (!quote.freightIncluded && quote.freightCharge === null) {
      missingReasons.push("Freight charge not provided");
    }
    if (!quote.insuranceIncluded && quote.insuranceCharge === null) {
      missingReasons.push("Insurance charge not provided");
    }
    if (quote.currency !== rfq.preferredCurrency) {
      missingReasons.push(
        `FX conversion from ${quote.currency} to ${rfq.preferredCurrency} pending dated rate`,
      );
    }

    const freightNum = quote.freightIncluded
      ? 0
      : quote.freightCharge !== null
        ? Number(quote.freightCharge)
        : null;
    const insuranceNum = quote.insuranceIncluded
      ? 0
      : quote.insuranceCharge !== null
        ? Number(quote.insuranceCharge)
        : null;
    const otherNum = quote.otherCharges !== null ? Number(quote.otherCharges) : 0;

    const isProvisional =
      missingReasons.length > 0 ||
      quote.status === "expired" ||
      quote.status === "withdrawn" ||
      quote.status === "draft";

    // Illustrative 10% duty + 19% VAT estimate when base charges are complete
    let dutiesNum: number | null = null;
    let taxesNum: number | null = null;
    let landedNum: number | null = null;
    let perUnitNum: number | null = null;

    if (freightNum !== null && insuranceNum !== null && quote.currency === rfq.preferredCurrency) {
      const cifBase = goods + freightNum + insuranceNum;
      dutiesNum = Number((cifBase * 0.1).toFixed(2));
      taxesNum = Number(((cifBase + dutiesNum) * 0.19).toFixed(2));
      landedNum = Number((cifBase + dutiesNum + taxesNum + otherNum).toFixed(2));
      perUnitNum = Number((landedNum / Math.max(1, qty)).toFixed(4));
    }

    return {
      quotationId: quote.id,
      supplierId: quote.supplierId,
      supplierName: quote.supplierName,
      revision: quote.revision,
      status: quote.status,
      quantity: quote.quantity,
      unit: quote.unit,
      unitPrice: quote.unitPrice,
      originalCurrency: quote.currency,
      comparisonCurrency: rfq.preferredCurrency,
      exchangeRateDate:
        quote.currency === rfq.preferredCurrency ? "2026-12-23" : null,
      exchangeRateSource:
        quote.currency === rfq.preferredCurrency
          ? "Same currency (Demo)"
          : null,
      goodsCost: goods.toFixed(2),
      freightCost:
        quote.freightIncluded
          ? "Included"
          : freightNum !== null
            ? freightNum.toFixed(2)
            : null,
      insuranceCost:
        quote.insuranceIncluded
          ? "Included"
          : insuranceNum !== null
            ? insuranceNum.toFixed(2)
            : null,
      estimatedDuties: dutiesNum !== null ? dutiesNum.toFixed(2) : null,
      estimatedTaxes: taxesNum !== null ? taxesNum.toFixed(2) : null,
      otherCharges: quote.otherCharges,
      estimatedLandedCost: landedNum !== null ? landedNum.toFixed(2) : null,
      estimatedPerUnitCost: perUnitNum !== null ? perUnitNum.toFixed(4) : null,
      incoterm: quote.incoterm,
      namedPlace: quote.namedPlace,
      deliveryLeadDays: quote.estimatedDeliveryDays,
      paymentTerms: quote.paymentTerms,
      validityDate: quote.validityDate,
      isProvisional,
      isLowestComparable: false,
      missingCostReasons: missingReasons,
      normalizationNote:
        quote.incoterm === rfq.preferredIncoterm
          ? `Aligned on ${quote.incoterm} ${quote.namedPlace}`
          : `Basis differs (${quote.incoterm} vs ${rfq.preferredIncoterm}); verify freight & duty scope`,
      verificationLabel:
        quote.supplierId === "mock-org-deccan-textiles"
          ? "Demo verified • IEC & OEKO-TEX"
          : "Demo verified • Sample profile",
      riskSummary: "No screening flags in synthetic fixture",
      provenance: "SIMULATED",
    };
  });

  // Highlight lowest comparable landed cost only among non-provisional active quotes
  const comparable = rows.filter(
    (r) =>
      !r.isProvisional &&
      r.estimatedLandedCost !== null &&
      (r.status === "submitted" || r.status === "revised" || r.status === "accepted"),
  );
  if (comparable.length >= 1) {
    let lowest = comparable[0];
    for (const row of comparable) {
      if (Number(row.estimatedLandedCost) < Number(lowest.estimatedLandedCost)) {
        lowest = row;
      }
    }
    lowest.isLowestComparable = true;
  }

  return rows;
}
