"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { QuoteComparisonRow, RfqRecord } from "@/lib/types/platform";

interface AcceptQuoteModalProps {
  rfq: RfqRecord;
  row: QuoteComparisonRow;
  onClose: () => void;
  onConfirmAccept: (quotationId: string) => Promise<void>;
}

export function AcceptQuoteModal({
  rfq,
  row,
  onClose,
  onConfirmAccept,
}: AcceptQuoteModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleConfirm() {
    if (submitting) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await onConfirmAccept(row.quotationId);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to accept quotation.",
      );
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="accept-quote-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2
            id="accept-quote-title"
            className="text-base font-semibold text-slate-900"
          >
            Confirm quotation acceptance
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-sm">
          <p className="text-xs text-[#64748B]">
            Accepting this quotation closes <strong>{rfq.reference}</strong>{" "}
            and creates an order reference from the agreed quotation snapshot.
            No payment is collected in this step.
          </p>

          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
            <div>
              <dt className="text-[#64748B]">Selected supplier</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {row.supplierName}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Quotation revision</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                Revision #{row.revision}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Product &amp; quantity</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {rfq.productName} ({row.quantity.toLocaleString()} {row.unit})
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Goods value</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {row.originalCurrency} {Number(row.goodsCost).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Delivery terms</dt>
              <dd className="mt-0.5 text-slate-900">
                {row.incoterm} {row.namedPlace} ({row.deliveryLeadDays} days)
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Payment terms</dt>
              <dd className="mt-0.5 text-slate-900">{row.paymentTerms}</dd>
            </div>
          </dl>

          {row.missingCostReasons.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Unresolved cost items: {row.missingCostReasons.join("; ")}
              </span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => void handleConfirm()}
              disabled={submitting}
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Creating order..." : "Confirm & accept quote"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
