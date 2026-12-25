"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Save, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type {
  QuotationRecord,
  RfqRecord,
  SubmitQuotationInput,
} from "@/lib/types/platform";

const INCOTERMS = ["FOB", "CIF", "CFR", "EXW", "FCA", "DDP"];
const CURRENCIES = ["USD", "EUR", "AED", "INR", "GBP"];

interface SupplierQuoteFormProps {
  rfq: RfqRecord;
  existingQuote?: QuotationRecord;
  onSubmitQuote: (input: SubmitQuotationInput) => Promise<void>;
}

export function SupplierQuoteForm({
  rfq,
  existingQuote,
  onSubmitQuote,
}: SupplierQuoteFormProps) {
  const isClosed =
    rfq.status === "closed" ||
    rfq.status === "cancelled" ||
    rfq.status === "draft" ||
    existingQuote?.status === "accepted";

  const [quantity, setQuantity] = useState(
    String(existingQuote?.quantity ?? rfq.quantity),
  );
  const [unit, setUnit] = useState(existingQuote?.unit ?? rfq.unit);
  const [unitPrice, setUnitPrice] = useState(existingQuote?.unitPrice ?? "");
  const [currency, setCurrency] = useState(
    existingQuote?.currency ?? rfq.preferredCurrency,
  );
  const [incoterm, setIncoterm] = useState(
    existingQuote?.incoterm ?? rfq.preferredIncoterm,
  );
  const [namedPlace, setNamedPlace] = useState(
    existingQuote?.namedPlace ?? rfq.preferredIncotermPlace,
  );
  const [freightIncluded, setFreightIncluded] = useState(
    existingQuote?.freightIncluded ?? false,
  );
  const [freightCharge, setFreightCharge] = useState(
    existingQuote?.freightCharge ?? "",
  );
  const [insuranceIncluded, setInsuranceIncluded] = useState(
    existingQuote?.insuranceIncluded ?? false,
  );
  const [insuranceCharge, setInsuranceCharge] = useState(
    existingQuote?.insuranceCharge ?? "",
  );
  const [otherCharges, setOtherCharges] = useState(
    existingQuote?.otherCharges ?? "",
  );
  const [productionLeadDays, setProductionLeadDays] = useState(
    String(existingQuote?.productionLeadDays ?? 21),
  );
  const [estimatedDeliveryDays, setEstimatedDeliveryDays] = useState(
    String(existingQuote?.estimatedDeliveryDays ?? 35),
  );
  const [paymentTerms, setPaymentTerms] = useState(
    existingQuote?.paymentTerms ?? "30% advance / 70% against B/L copy",
  );
  const [validityDate, setValidityDate] = useState(
    existingQuote?.validityDate ?? "2027-02-15",
  );
  const [commercialNotes, setCommercialNotes] = useState(
    existingQuote?.commercialNotes ?? "",
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function submitWithMode(saveAsDraft: boolean) {
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
      setErrorMessage("Offer quantity must be a positive whole number.");
      return;
    }
    if (!/^\d+(\.\d{1,6})?$/.test(unitPrice.trim()) || Number(unitPrice) <= 0) {
      setErrorMessage("Unit price must be a positive decimal number.");
      return;
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    if (!validityDate || validityDate < todayStr) {
      setErrorMessage("Quotation validity date cannot be in the past.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitQuote({
        quantity: parsedQty,
        unit: unit.trim() || rfq.unit,
        unitPrice: unitPrice.trim(),
        currency,
        incoterm,
        namedPlace: namedPlace.trim(),
        freightIncluded,
        freightCharge: freightIncluded
          ? null
          : freightCharge.trim() || null,
        insuranceIncluded,
        insuranceCharge: insuranceIncluded
          ? null
          : insuranceCharge.trim() || null,
        otherCharges: otherCharges.trim() || null,
        productionLeadDays: Math.max(1, Number(productionLeadDays) || 1),
        estimatedDeliveryDays: Math.max(1, Number(estimatedDeliveryDays) || 1),
        paymentTerms: paymentTerms.trim(),
        validityDate,
        commercialNotes: commercialNotes.trim(),
        saveAsDraft,
      });
      setSuccessMessage(
        saveAsDraft
          ? "Quotation draft saved."
          : existingQuote
            ? "Revised quotation submitted."
            : "Quotation submitted to buyer.",
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to submit quotation.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitWithMode(false);
  }

  return (
    <Card>
      <CardHeader className="border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {existingQuote
              ? `Your quotation (Revision #${existingQuote.revision})`
              : "Submit supplier quotation"}
          </h2>
          {existingQuote && (
            <Badge variant="info">{existingQuote.status}</Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {isClosed && (
          <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-[#64748B]">
            Quotation submission is locked because this RFQ is{" "}
            <strong className="text-slate-800">{rfq.status}</strong>
            {existingQuote?.status === "accepted"
              ? " and your quotation has been accepted."
              : "."}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="q-qty"
                className="block text-xs font-medium text-slate-700"
              >
                Offer quantity &amp; unit *
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="q-qty"
                  type="number"
                  min={1}
                  disabled={isClosed}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                />
                <input
                  aria-label="Unit"
                  type="text"
                  disabled={isClosed}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-20 rounded-lg border border-slate-200 px-2.5 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="q-price"
                className="block text-xs font-medium text-slate-700"
              >
                Unit price &amp; currency *
              </label>
              <div className="mt-1 flex gap-2">
                <select
                  aria-label="Currency"
                  disabled={isClosed}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  id="q-price"
                  type="text"
                  inputMode="decimal"
                  disabled={isClosed}
                  required
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  placeholder="2.40"
                  className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="q-incoterm"
                className="block text-xs font-medium text-slate-700"
              >
                Incoterm &amp; named place *
              </label>
              <div className="mt-1 flex gap-2">
                <select
                  id="q-incoterm"
                  disabled={isClosed}
                  value={incoterm}
                  onChange={(e) => setIncoterm(e.target.value)}
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                >
                  {INCOTERMS.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Named place"
                  type="text"
                  disabled={isClosed}
                  required
                  value={namedPlace}
                  onChange={(e) => setNamedPlace(e.target.value)}
                  className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="q-validity"
                className="block text-xs font-medium text-slate-700"
              >
                Valid until *
              </label>
              <input
                id="q-validity"
                type="date"
                disabled={isClosed}
                required
                value={validityDate}
                onChange={(e) => setValidityDate(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="q-freight"
                  className="text-xs font-medium text-slate-700"
                >
                  Freight charge ({currency})
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                  <input
                    type="checkbox"
                    disabled={isClosed}
                    checked={freightIncluded}
                    onChange={(e) => setFreightIncluded(e.target.checked)}
                  />
                  Included
                </label>
              </div>
              <input
                id="q-freight"
                type="text"
                inputMode="decimal"
                disabled={isClosed || freightIncluded}
                value={freightIncluded ? "Included" : freightCharge}
                onChange={(e) => setFreightCharge(e.target.value)}
                placeholder="1600.00 (optional)"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="q-insurance"
                  className="text-xs font-medium text-slate-700"
                >
                  Insurance charge ({currency})
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                  <input
                    type="checkbox"
                    disabled={isClosed}
                    checked={insuranceIncluded}
                    onChange={(e) => setInsuranceIncluded(e.target.checked)}
                  />
                  Included
                </label>
              </div>
              <input
                id="q-insurance"
                type="text"
                inputMode="decimal"
                disabled={isClosed || insuranceIncluded}
                value={insuranceIncluded ? "Included" : insuranceCharge}
                onChange={(e) => setInsuranceCharge(e.target.value)}
                placeholder="250.00 (optional)"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label
                htmlFor="q-other"
                className="block text-xs font-medium text-slate-700"
              >
                Other charges ({currency})
              </label>
              <input
                id="q-other"
                type="text"
                inputMode="decimal"
                disabled={isClosed}
                value={otherCharges}
                onChange={(e) => setOtherCharges(e.target.value)}
                placeholder="200.00"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label
                htmlFor="q-lead"
                className="block text-xs font-medium text-slate-700"
              >
                Production / Delivery (days)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="q-lead"
                  aria-label="Production lead days"
                  type="number"
                  min={1}
                  disabled={isClosed}
                  value={productionLeadDays}
                  onChange={(e) => setProductionLeadDays(e.target.value)}
                  className="w-1/2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                />
                <input
                  aria-label="Estimated delivery days"
                  type="number"
                  min={1}
                  disabled={isClosed}
                  value={estimatedDeliveryDays}
                  onChange={(e) => setEstimatedDeliveryDays(e.target.value)}
                  className="w-1/2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="q-payment"
                className="block text-xs font-medium text-slate-700"
              >
                Payment terms *
              </label>
              <input
                id="q-payment"
                type="text"
                disabled={isClosed}
                required
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="q-notes"
                className="block text-xs font-medium text-slate-700"
              >
                Commercial notes
              </label>
              <input
                id="q-notes"
                type="text"
                disabled={isClosed}
                value={commercialNotes}
                onChange={(e) => setCommercialNotes(e.target.value)}
                placeholder="Packing, inspection, or port notes"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
              />
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{successMessage}</span>
            </div>
          )}

          {!isClosed && (
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => void submitWithMode(true)}
              >
                <Save className="h-4 w-4" />
                Save draft
              </Button>
              <Button type="submit" disabled={submitting}>
                <Send className="h-4 w-4" />
                {submitting
                  ? "Submitting..."
                  : existingQuote
                    ? "Submit revised quotation"
                    : "Submit quotation"}
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
