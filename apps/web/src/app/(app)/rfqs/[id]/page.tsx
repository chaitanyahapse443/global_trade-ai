"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  PackageCheck,
  Send,
} from "lucide-react";
import { AiContextLink } from "@/components/ai/ai-context-link";
import { AcceptQuoteModal } from "@/components/rfqs/accept-quote-modal";
import { NegotiationPanel } from "@/components/rfqs/negotiation-panel";
import { QuoteComparisonPanel } from "@/components/rfqs/quote-comparison-panel";
import { SupplierQuoteForm } from "@/components/rfqs/supplier-quote-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { fetchAgentRunById } from "@/lib/api/ai-workspace";
import { getApiMode, ApiClientError } from "@/lib/api/client";
import {
  acceptQuotation,
  fetchNegotiationMessages,
  fetchQuotationsForRfq,
  fetchQuoteComparison,
  fetchRfqById,
  postNegotiationMessage,
  publishRfq,
  submitOrReviseQuotation,
} from "@/lib/api/rfqs";
import { useAuth } from "@/lib/auth/auth-context";
import type {
  CreateNegotiationMessageInput,
  NegotiationMessage,
  QuotationRecord,
  QuoteComparisonRow,
  RfqRecord,
  SubmitQuotationInput,
} from "@/lib/types/platform";

export default function RfqDetailPage() {
  const params = useParams<{ id: string }>();
  const rfqId = params?.id ?? "";
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [rfq, setRfq] = useState<RfqRecord | null>(null);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [comparisonRows, setComparisonRows] = useState<QuoteComparisonRow[]>(
    [],
  );
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [messages, setMessages] = useState<NegotiationMessage[]>([]);
  const [acceptTarget, setAcceptTarget] = useState<QuoteComparisonRow | null>(
    null,
  );
  const [orderCreatedBanner, setOrderCreatedBanner] = useState<string | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [approvedDraftBody, setApprovedDraftBody] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    if (!session || !activeOrg || getApiMode() !== "mock") return;
    const approvedRunId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("approvedRunId")
        : null;
    if (!approvedRunId) return;

    const controller = new AbortController();
    fetchAgentRunById({
      runId: approvedRunId,
      viewerOrganization: activeOrg,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((run) => {
        if (
          !controller.signal.aborted &&
          run.approvalRequest?.decision === "approved"
        ) {
          setApprovedDraftBody(run.approvalRequest.draftNote);
        }
      })
      .catch(() => {
        // Ignore unauthorized or missing draft reference.
      });

    return () => controller.abort();
  }, [session, activeOrg]);

  useEffect(() => {
    if (!session || !activeOrg || !rfqId) return;
    const controller = new AbortController();

    async function fetchDetails() {
      if (!session || !activeOrg) return;
      const rfqData = await fetchRfqById({
        id: rfqId,
        viewerOrganization: activeOrg,
        token: session.accessToken,
        signal: controller.signal,
      });
      const quotes = await fetchQuotationsForRfq({
        rfqId,
        viewerOrganization: activeOrg,
        token: session.accessToken,
        signal: controller.signal,
      });
      const rows =
        activeOrg.role !== "supplier"
          ? await fetchQuoteComparison({
              rfqId,
              viewerOrganization: activeOrg,
              token: session.accessToken,
              signal: controller.signal,
            })
          : [];
      const defaultQuoteId =
        selectedQuoteId && quotes.some((q) => q.id === selectedQuoteId)
          ? selectedQuoteId
          : (quotes[0]?.id ?? null);
      const thread = defaultQuoteId
        ? await fetchNegotiationMessages({
            rfqId,
            quotationId: defaultQuoteId,
            viewerOrganization: activeOrg,
            token: session.accessToken,
            signal: controller.signal,
          })
        : [];
      return { rfqData, quotes, rows, defaultQuoteId, thread };
    }

    fetchDetails()
      .then((res) => {
        if (!res || controller.signal.aborted) return;
        setRfq(res.rfqData);
        setQuotations(res.quotes);
        setComparisonRows(res.rows);
        setSelectedQuoteId(res.defaultQuoteId);
        setMessages(res.thread);
        setErrorMessage(null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError && err.status === 401) {
          signOut("expired");
          return;
        }
        setErrorMessage(
          err instanceof ApiClientError
            ? `${err.message} (${err.code})`
            : err instanceof Error
              ? err.message
              : "Unable to load RFQ details.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [session, activeOrg, rfqId, reloadTick, selectedQuoteId, signOut]);

  async function handleSelectNegotiate(quotationId: string) {
    if (!session || !activeOrg) return;
    setSelectedQuoteId(quotationId);
    const thread = await fetchNegotiationMessages({
      rfqId,
      quotationId,
      viewerOrganization: activeOrg,
      token: session.accessToken,
    });
    setMessages(thread);
  }

  async function handlePublishRfq() {
    if (!session || !activeOrg || !rfq) return;
    setPublishing(true);
    try {
      await publishRfq({
        rfqId: rfq.id,
        buyerOrg: activeOrg,
        token: session.accessToken,
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to publish RFQ.",
      );
    } finally {
      setPublishing(false);
    }
  }

  async function handleSupplierSubmitQuote(input: SubmitQuotationInput) {
    if (!session || !activeOrg || !rfq) return;
    await submitOrReviseQuotation({
      rfqId: rfq.id,
      input,
      supplierOrg: activeOrg,
      token: session.accessToken,
    });
    setReloadTick((t) => t + 1);
  }

  async function handleSendMessage(input: CreateNegotiationMessageInput) {
    if (!session || !activeOrg || !rfq) return;
    await postNegotiationMessage({
      rfqId: rfq.id,
      input,
      senderOrg: activeOrg,
      token: session.accessToken,
    });
    await handleSelectNegotiate(input.quotationId);
  }

  async function handleConfirmAccept(quotationId: string) {
    if (!session || !activeOrg || !rfq) return;
    const result = await acceptQuotation({
      rfqId: rfq.id,
      quotationId,
      buyerOrg: activeOrg,
      token: session.accessToken,
    });
    setOrderCreatedBanner(
      `Quotation accepted (Rev #${result.acceptedRevision}). Resulting order reference: ${result.orderReference}`,
    );
    setReloadTick((t) => t + 1);
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-6 w-44 animate-pulse rounded bg-slate-200" />
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (errorMessage || !rfq) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            RFQ unavailable
          </h1>
          <p className="mt-1 max-w-md text-sm text-[#64748B]">
            {errorMessage ?? "The requested RFQ could not be found."}
          </p>
          <Link
            href="/rfqs"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to RFQs
          </Link>
        </CardContent>
      </Card>
    );
  }

  const isBuyer = activeOrg?.role === "buyer" || activeOrg?.role === "admin";
  const isSupplier = activeOrg?.role === "supplier";
  const ownSupplierQuote = isSupplier ? quotations[0] : undefined;
  const activeNegotiationQuote = quotations.find(
    (q) => q.id === selectedQuoteId,
  );

  return (
    <div className="space-y-6">
      {/* Top breadcrumb + Publish button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/rfqs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to RFQs &amp; Quotes
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <AiContextLink
            workflow="negotiation_assistance"
            label="Prepare negotiation draft"
            entityRef={rfq.reference}
          />
          {isBuyer && rfq.status === "draft" && (
            <Button onClick={() => void handlePublishRfq()} disabled={publishing}>
              <Send className="h-4 w-4" />
              {publishing ? "Publishing..." : "Publish RFQ"}
            </Button>
          )}
        </div>
      </div>

      {/* Resulting Order Confirmation */}
      {(orderCreatedBanner || rfq.resultingOrderRef) && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-950"
        >
          <div className="flex items-center gap-2.5">
            <PackageCheck className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              {orderCreatedBanner ??
                `Quotation accepted. Resulting order reference: ${rfq.resultingOrderRef}`}
            </span>
          </div>
          <Link
            href="/orders"
            className="inline-flex h-8 items-center rounded-lg bg-[#142942] px-3 text-xs font-medium text-white hover:bg-[#1D3857]"
          >
            View in Orders →
          </Link>
        </div>
      )}

      {/* RFQ Header & Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold text-slate-900">
                {rfq.reference} — {rfq.productName}
              </h1>
              <Badge variant="info">{rfq.status}</Badge>
              <Badge variant="neutral">{rfq.provenance}</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4 text-sm">
            <p className="text-slate-700">{rfq.requirementDescription}</p>
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3.5 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-[#64748B]">Quantity</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {rfq.quantity.toLocaleString()} {rfq.unit}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Corridor</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {rfq.originCountryCode} → {rfq.destinationNamedPlace} (
                  {rfq.destinationCountryCode})
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Preferred terms</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {rfq.preferredIncoterm} {rfq.preferredIncotermPlace} (
                  {rfq.preferredCurrency})
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Submission deadline</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {rfq.submissionDeadline}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Required delivery</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {rfq.requiredDeliveryDate}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Certifications</dt>
                <dd className="mt-0.5 text-slate-900">
                  {rfq.requestedCertifications.join(", ") || "None specified"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Invited Suppliers & Response Summary */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              {isSupplier ? "Invitation status" : "Invited suppliers"}
            </h2>
            {!isSupplier && (
              <Badge variant="teal">
                {rfq.quoteCount} / {rfq.invitedSuppliers.length} responded
              </Badge>
            )}
          </CardHeader>
          <CardContent className="pt-4">
            {isSupplier ? (
              <div className="space-y-2 text-xs text-slate-700">
                <p className="flex items-center gap-1.5 font-medium text-slate-900">
                  <CheckCircle2 className="h-4 w-4 text-[#087F83]" />
                  Your organization ({activeOrg?.name}) is invited to quote on
                  this RFQ.
                </p>
                <p className="text-[#64748B]">
                  Competing supplier quotations and buyer internal budgets are
                  never visible to suppliers.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {rfq.invitedSuppliers.map((sup) => (
                  <li
                    key={sup.supplierId}
                    className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <span className="font-medium text-slate-900">
                        {sup.supplierName}
                      </span>
                      <span className="block text-[#64748B]">
                        {sup.countryName} ({sup.countryCode})
                      </span>
                    </div>
                    <Badge variant={sup.responded ? "teal" : "warning"}>
                      {sup.responded ? "Responded" : "Pending"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Buyer: Comparison Table */}
      {isBuyer && (
        <QuoteComparisonPanel
          rfq={rfq}
          rows={comparisonRows}
          selectedNegotiationQuoteId={selectedQuoteId}
          onSelectNegotiate={(qId) => void handleSelectNegotiate(qId)}
          onRequestAccept={(row) => setAcceptTarget(row)}
        />
      )}

      {/* Supplier: Quotation Submission / Revision Form */}
      {isSupplier && (
        <SupplierQuoteForm
          rfq={rfq}
          existingQuote={ownSupplierQuote}
          onSubmitQuote={handleSupplierSubmitQuote}
        />
      )}

      {/* Negotiation Thread */}
      {activeNegotiationQuote && (
        <NegotiationPanel
          rfq={rfq}
          quotation={activeNegotiationQuote}
          messages={messages}
          initialDraftBody={approvedDraftBody}
          onSendMessage={handleSendMessage}
        />
      )}

      {/* Quote Acceptance Confirmation Dialog */}
      {acceptTarget && (
        <AcceptQuoteModal
          rfq={rfq}
          row={acceptTarget}
          onClose={() => setAcceptTarget(null)}
          onConfirmAccept={handleConfirmAccept}
        />
      )}
    </div>
  );
}
