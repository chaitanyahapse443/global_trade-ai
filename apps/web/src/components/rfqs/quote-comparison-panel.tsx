"use client";

import { AlertCircle, CheckCircle2, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useAuth } from "@/lib/auth/auth-context";
import type { QuoteComparisonRow, RfqRecord } from "@/lib/types/platform";

interface QuoteComparisonPanelProps {
  rfq: RfqRecord;
  rows: QuoteComparisonRow[];
  selectedNegotiationQuoteId: string | null;
  onSelectNegotiate: (quotationId: string) => void;
  onRequestAccept: (row: QuoteComparisonRow) => void;
}

function renderMoney(value: string | null, currency: string): string {
  if (value === null) return "Unavailable";
  if (value === "Included") return "Included";
  return `${currency} ${Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function QuoteComparisonPanel({
  rfq,
  rows,
  selectedNegotiationQuoteId,
  onSelectNegotiate,
  onRequestAccept,
}: QuoteComparisonPanelProps) {
  const { apiMode } = useAuth();
  const todayStr = new Date().toISOString().slice(0, 10);
  const canAcceptAny =
    rfq.status !== "closed" &&
    rfq.status !== "cancelled" &&
    !rfq.acceptedQuoteId;

  return (
    <Card>
      <CardHeader className="border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Quotation landed-cost comparison
          </h2>
          <Badge variant="neutral">
            {apiMode === "mock" ? "Simulated comparison" : "Backend calculation"}
          </Badge>
        </div>
        <span className="text-xs text-[#64748B]">
          Comparison currency: {rfq.preferredCurrency}
        </span>
      </CardHeader>

      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-[#64748B]">
            No submitted quotations available to compare yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[#64748B]">
                  <th className="py-3 pr-3 pl-5 font-medium">Metric</th>
                  {rows.map((row) => (
                    <th key={row.quotationId} className="py-3 px-4 font-semibold text-slate-900">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{row.supplierName}</span>
                        <Badge variant="info">Rev #{row.revision}</Badge>
                        {row.isLowestComparable && (
                          <Badge variant="teal">Lowest comparable</Badge>
                        )}
                        {row.isProvisional && (
                          <Badge variant="warning">Provisional</Badge>
                        )}
                        {row.status === "accepted" && (
                          <Badge variant="success">Accepted</Badge>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 pr-3 pl-5 font-medium text-[#64748B]">
                    Quantity &amp; unit price
                  </td>
                  {rows.map((r) => (
                    <td key={r.quotationId} className="py-2.5 px-4 text-slate-900">
                      {r.quantity.toLocaleString()} {r.unit} ×{" "}
                      <strong>
                        {r.originalCurrency} {r.unitPrice}
                      </strong>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 pl-5 font-medium text-[#64748B]">
                    Goods cost
                  </td>
                  {rows.map((r) => (
                    <td key={r.quotationId} className="py-2.5 px-4 text-slate-900">
                      {renderMoney(r.goodsCost, r.comparisonCurrency)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 pl-5 font-medium text-[#64748B]">
                    Freight / Insurance
                  </td>
                  {rows.map((r) => (
                    <td key={r.quotationId} className="py-2.5 px-4 text-slate-700">
                      <span
                        className={
                          r.freightCost === null ? "text-amber-700 font-medium" : ""
                        }
                      >
                        {renderMoney(r.freightCost, r.comparisonCurrency)}
                      </span>
                      {" / "}
                      <span
                        className={
                          r.insuranceCost === null
                            ? "text-amber-700 font-medium"
                            : ""
                        }
                      >
                        {renderMoney(r.insuranceCost, r.comparisonCurrency)}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 pl-5 font-medium text-[#64748B]">
                    Est. duties / taxes / other
                  </td>
                  {rows.map((r) => (
                    <td key={r.quotationId} className="py-2.5 px-4 text-slate-700">
                      {renderMoney(r.estimatedDuties, r.comparisonCurrency)} /{" "}
                      {renderMoney(r.estimatedTaxes, r.comparisonCurrency)} /{" "}
                      {r.otherCharges
                        ? renderMoney(r.otherCharges, r.comparisonCurrency)
                        : "Unavailable"}
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/50">
                  <td className="py-3 pr-3 pl-5 font-semibold text-slate-900">
                    Total est. landed cost
                  </td>
                  {rows.map((r) => (
                    <td key={r.quotationId} className="py-3 px-4">
                      <span className="text-sm font-semibold text-slate-900">
                        {renderMoney(r.estimatedLandedCost, r.comparisonCurrency)}
                      </span>
                      {r.estimatedPerUnitCost && (
                        <span className="block text-[11px] text-[#64748B]">
                          Est. {r.comparisonCurrency} {r.estimatedPerUnitCost} /{" "}
                          {r.unit}
                        </span>
                      )}
                      {r.missingCostReasons.length > 0 && (
                        <span className="mt-1 flex items-center gap-1 text-[11px] text-amber-800">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          {r.missingCostReasons[0]}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 pl-5 font-medium text-[#64748B]">
                    Incoterm &amp; normalization
                  </td>
                  {rows.map((r) => (
                    <td key={r.quotationId} className="py-2.5 px-4 text-slate-700">
                      <span className="font-medium text-slate-900">
                        {r.incoterm} {r.namedPlace}
                      </span>
                      <span className="block text-[11px] text-[#64748B]">
                        {r.normalizationNote}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 pl-5 font-medium text-[#64748B]">
                    Lead time / Payment / Validity
                  </td>
                  {rows.map((r) => (
                    <td key={r.quotationId} className="py-2.5 px-4 text-slate-700">
                      {r.deliveryLeadDays} days • {r.paymentTerms}
                      <span className="block text-[11px] text-[#64748B]">
                        Valid until {r.validityDate}
                        {r.exchangeRateDate
                          ? ` • FX: ${r.exchangeRateDate} (${r.exchangeRateSource})`
                          : " • FX rate unavailable"}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 pl-5 font-medium text-[#64748B]">
                    Verification &amp; risk
                  </td>
                  {rows.map((r) => (
                    <td key={r.quotationId} className="py-2.5 px-4 text-slate-700">
                      <span className="block">{r.verificationLabel}</span>
                      <span className="block text-[11px] text-[#64748B]">
                        {r.riskSummary}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-3 pl-5 font-medium text-[#64748B]">
                    Actions
                  </td>
                  {rows.map((r) => {
                    const isExpiredByDate = r.validityDate < todayStr;
                    const eligibleForAccept =
                      canAcceptAny &&
                      !isExpiredByDate &&
                      (r.status === "submitted" || r.status === "revised");
                    const isNegotiating =
                      selectedNegotiationQuoteId === r.quotationId;

                    return (
                      <td key={r.quotationId} className="py-3 px-4">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant={isNegotiating ? "secondary" : "outline"}
                            onClick={() => onSelectNegotiate(r.quotationId)}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Negotiate
                          </Button>
                          {eligibleForAccept && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => onRequestAccept(r)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Accept quote
                            </Button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
