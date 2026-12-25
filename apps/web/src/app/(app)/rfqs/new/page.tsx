"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Send, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { fetchProductById } from "@/lib/api/catalog";
import { ApiClientError } from "@/lib/api/client";
import { fetchDiscoveryPartners } from "@/lib/api/discovery";
import { createRfq } from "@/lib/api/rfqs";
import { useAuth } from "@/lib/auth/auth-context";
import type { DiscoveryPartnerSummary } from "@/lib/types/platform";

const INCOTERMS = ["FOB", "CIF", "CFR", "EXW", "FCA", "DDP"];
const CURRENCIES = ["USD", "EUR", "AED", "INR", "GBP"];

export default function NewRfqPage() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [productId, setProductId] = useState<string | undefined>(undefined);
  const [productName, setProductName] = useState("");
  const [requirementDescription, setRequirementDescription] = useState("");
  const [quantity, setQuantity] = useState("1000");
  const [unit, setUnit] = useState("pcs");
  const [specificationsSummary, setSpecificationsSummary] = useState("");
  const [packagingRequirements, setPackagingRequirements] = useState("");
  const [originCountryCode, setOriginCountryCode] = useState("IN");
  const [destinationCountryCode, setDestinationCountryCode] = useState("DE");
  const [destinationNamedPlace, setDestinationNamedPlace] = useState("Hamburg");
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState("2027-03-15");
  const [preferredCurrency, setPreferredCurrency] = useState("USD");
  const [preferredIncoterm, setPreferredIncoterm] = useState("CIF");
  const [preferredIncotermPlace, setPreferredIncotermPlace] =
    useState("Hamburg");
  const [certificationsText, setCertificationsText] = useState("");
  const [submissionDeadline, setSubmissionDeadline] = useState("2027-01-25");
  const [additionalRequirements, setAdditionalRequirements] = useState("");

  const [suppliers, setSuppliers] = useState<DiscoveryPartnerSummary[]>([]);
  const [selectedSupplierIds, setSelectedSupplierIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !activeOrg) return;
    const controller = new AbortController();
    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const prefillProductId = params?.get("productId");
    const prefillSupplierId = params?.get("supplierId");

    fetchDiscoveryPartners({
      partnerType: "supplier",
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((list) => {
        if (!controller.signal.aborted) {
          setSuppliers(list);
          if (prefillSupplierId) {
            setSelectedSupplierIds([prefillSupplierId]);
          }
        }
      })
      .catch(() => {
        // Handled cleanly if unavailable.
      });

    if (prefillProductId) {
      fetchProductById({
        id: prefillProductId,
        viewerOrganization: activeOrg,
        token: session.accessToken,
        signal: controller.signal,
      })
        .then((prod) => {
          if (controller.signal.aborted) return;
          setProductId(prod.id);
          setProductName(prod.name);
          setRequirementDescription(prod.description);
          setQuantity(String(prod.moq));
          setUnit(prod.moqUnit);
          setPackagingRequirements(prod.packaging);
          setOriginCountryCode(prod.countryCode);
          setPreferredCurrency(prod.currency);
          setSpecificationsSummary(
            prod.specifications.map((s) => `${s.label}: ${s.value}`).join(" • "),
          );
          setCertificationsText(prod.certificates.join(", "));
          setSelectedSupplierIds((prev) =>
            prev.includes(prod.supplierId) ? prev : [...prev, prod.supplierId],
          );
        })
        .catch(() => {
          // Ignore invalid prefill ID; user can enter fields manually.
        });
    }

    return () => controller.abort();
  }, [session, activeOrg]);

  if (activeOrg?.role === "supplier") {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <h1 className="text-lg font-semibold text-slate-900">
            Buyer organization required
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Only authorized buyer organizations can create and publish RFQs.
          </p>
          <Link
            href="/rfqs"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to RFQs
          </Link>
        </CardContent>
      </Card>
    );
  }

  function toggleSupplier(id: string) {
    setSelectedSupplierIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function submitRfq(publishImmediately: boolean) {
    if (!session || !activeOrg) return;
    setErrorMessage(null);

    if (
      !productName.trim() ||
      !requirementDescription.trim() ||
      !destinationNamedPlace.trim() ||
      !unit.trim()
    ) {
      setErrorMessage(
        "Product name, requirement description, unit, and named destination are required.",
      );
      return;
    }
    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
      setErrorMessage("Quantity must be a positive whole number.");
      return;
    }
    if (
      !/^[A-Za-z]{2}$/.test(originCountryCode.trim()) ||
      !/^[A-Za-z]{2}$/.test(destinationCountryCode.trim())
    ) {
      setErrorMessage("Origin and destination countries must be 2-letter ISO codes.");
      return;
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    if (!submissionDeadline || submissionDeadline < todayStr) {
      setErrorMessage("Submission deadline cannot be in the past.");
      return;
    }
    if (!requiredDeliveryDate || requiredDeliveryDate < submissionDeadline) {
      setErrorMessage(
        "Required delivery date must be on or after the submission deadline.",
      );
      return;
    }
    if (publishImmediately && selectedSupplierIds.length === 0) {
      setErrorMessage(
        "Select at least one supplier invitation before publishing.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await createRfq({
        input: {
          productId,
          productName: productName.trim(),
          requirementDescription: requirementDescription.trim(),
          quantity: parsedQty,
          unit: unit.trim() || "pcs",
          specificationsSummary: specificationsSummary.trim(),
          packagingRequirements: packagingRequirements.trim(),
          originCountryCode: originCountryCode.trim().toUpperCase(),
          destinationCountryCode: destinationCountryCode.trim().toUpperCase(),
          destinationNamedPlace: destinationNamedPlace.trim(),
          requiredDeliveryDate,
          preferredCurrency,
          preferredIncoterm,
          preferredIncotermPlace: preferredIncotermPlace.trim(),
          requestedCertifications: certificationsText
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean),
          invitedSupplierIds: selectedSupplierIds,
          submissionDeadline,
          additionalRequirements: additionalRequirements.trim(),
          publishImmediately,
        },
        buyerOrg: activeOrg,
        token: session.accessToken,
      });
      router.push(`/rfqs/${created.id}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        signOut("expired");
        return;
      }
      setErrorMessage(
        err instanceof ApiClientError
          ? `${err.message} (${err.code})`
          : err instanceof Error
            ? err.message
            : "Unable to create RFQ.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitRfq(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/rfqs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to RFQs
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Create Request for Quotation
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Save as a private draft or publish to invited suppliers.
        </p>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-6">
        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Product &amp; commercial requirements
            </h2>
          </CardHeader>
          <CardContent className="pt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="rfq-product"
                className="block text-xs font-medium text-slate-700"
              >
                Product or requirement title *
              </label>
              <input
                id="rfq-product"
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="rfq-qty"
                className="block text-xs font-medium text-slate-700"
              >
                Quantity &amp; unit *
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="rfq-qty"
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
                <input
                  aria-label="Unit of measure"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-24 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label
                htmlFor="rfq-desc"
                className="block text-xs font-medium text-slate-700"
              >
                Requirement description *
              </label>
              <textarea
                id="rfq-desc"
                rows={2}
                required
                value={requirementDescription}
                onChange={(e) => setRequirementDescription(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="rfq-specs"
                className="block text-xs font-medium text-slate-700"
              >
                Specifications summary
              </label>
              <input
                id="rfq-specs"
                type="text"
                value={specificationsSummary}
                onChange={(e) => setSpecificationsSummary(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="rfq-pkg"
                className="block text-xs font-medium text-slate-700"
              >
                Packaging requirements
              </label>
              <input
                id="rfq-pkg"
                type="text"
                value={packagingRequirements}
                onChange={(e) => setPackagingRequirements(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="rfq-certs"
                className="block text-xs font-medium text-slate-700"
              >
                Requested certifications (comma-separated)
              </label>
              <input
                id="rfq-certs"
                type="text"
                value={certificationsText}
                onChange={(e) => setCertificationsText(e.target.value)}
                placeholder="OEKO-TEX Standard 100, ISO 9001"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="rfq-origin"
                className="block text-xs font-medium text-slate-700"
              >
                Origin ISO *
              </label>
              <input
                id="rfq-origin"
                type="text"
                maxLength={2}
                required
                value={originCountryCode}
                onChange={(e) =>
                  setOriginCountryCode(e.target.value.toUpperCase())
                }
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="rfq-dest-iso"
                className="block text-xs font-medium text-slate-700"
              >
                Destination country ISO *
              </label>
              <input
                id="rfq-dest-iso"
                type="text"
                maxLength={2}
                required
                value={destinationCountryCode}
                onChange={(e) =>
                  setDestinationCountryCode(e.target.value.toUpperCase())
                }
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="rfq-dest-place"
                className="block text-xs font-medium text-slate-700"
              >
                Named destination *
              </label>
              <input
                id="rfq-dest-place"
                type="text"
                required
                value={destinationNamedPlace}
                onChange={(e) => setDestinationNamedPlace(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="rfq-currency"
                className="block text-xs font-medium text-slate-700"
              >
                Preferred currency
              </label>
              <select
                id="rfq-currency"
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rfq-incoterm"
                className="block text-xs font-medium text-slate-700"
              >
                Preferred Incoterm &amp; place
              </label>
              <div className="mt-1 flex gap-2">
                <select
                  id="rfq-incoterm"
                  value={preferredIncoterm}
                  onChange={(e) => setPreferredIncoterm(e.target.value)}
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                >
                  {INCOTERMS.map((inc) => (
                    <option key={inc} value={inc}>
                      {inc}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Incoterm named place"
                  type="text"
                  value={preferredIncotermPlace}
                  onChange={(e) => setPreferredIncotermPlace(e.target.value)}
                  className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="rfq-deadline"
                className="block text-xs font-medium text-slate-700"
              >
                Quote submission deadline *
              </label>
              <input
                id="rfq-deadline"
                type="date"
                required
                value={submissionDeadline}
                onChange={(e) => setSubmissionDeadline(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="rfq-delivery"
                className="block text-xs font-medium text-slate-700"
              >
                Required delivery date *
              </label>
              <input
                id="rfq-delivery"
                type="date"
                required
                value={requiredDeliveryDate}
                onChange={(e) => setRequiredDeliveryDate(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="rfq-notes"
                className="block text-xs font-medium text-slate-700"
              >
                Additional commercial requirements
              </label>
              <input
                id="rfq-notes"
                type="text"
                value={additionalRequirements}
                onChange={(e) => setAdditionalRequirements(e.target.value)}
                placeholder="Inspection, payment terms, or sampling notes"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>
          </CardContent>
        </Card>

        {/* Supplier invitations */}
        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Invited suppliers
            </h2>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {suppliers.map((sup) => {
                const checked = selectedSupplierIds.includes(sup.id);
                return (
                  <label
                    key={sup.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors ${
                      checked
                        ? "border-[#2563EB] bg-blue-50/40"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSupplier(sup.id)}
                      className="mt-0.5 accent-[#2563EB]"
                    />
                    <span className="min-w-0">
                      <span className="block font-medium text-slate-900">
                        {sup.companyName}
                      </span>
                      <span className="block text-xs text-[#64748B]">
                        {sup.countryName} • {sup.categories.join(", ")}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {errorMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => void submitRfq(false)}
          >
            <Save className="h-4 w-4" />
            Save draft
          </Button>
          <Button type="submit" disabled={submitting}>
            <Send className="h-4 w-4" />
            {submitting ? "Submitting..." : "Publish RFQ"}
          </Button>
        </div>
      </form>
    </div>
  );
}
