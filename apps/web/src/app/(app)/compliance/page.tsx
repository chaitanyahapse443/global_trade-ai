"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  RefreshCw,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { AiContextLink } from "@/components/ai/ai-context-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import {
  fetchOrderCompliances,
  reviewTradeDocument,
  submitTradeDocumentMetadata,
} from "@/lib/api/transactions";
import { useAuth } from "@/lib/auth/auth-context";
import type {
  ComplianceCheckStatus,
  DocumentReviewStatus,
  OrderComplianceRecord,
  TradeDocumentItem,
} from "@/lib/types/platform";

const CHECK_BADGE: Record<
  ComplianceCheckStatus,
  { label: string; variant: "teal" | "warning" | "danger" | "neutral" | "info" }
> = {
  reviewed: { label: "Reviewed", variant: "teal" },
  pending_review: { label: "Pending review", variant: "info" },
  review_required: { label: "Review required", variant: "warning" },
  potential_match: { label: "Potential match", variant: "danger" },
  not_checked: { label: "Not checked", variant: "neutral" },
  unavailable: { label: "Unavailable", variant: "neutral" },
};

const DOC_BADGE: Record<
  DocumentReviewStatus,
  { label: string; variant: "danger" | "info" | "warning" | "teal" | "neutral" }
> = {
  missing: { label: "Missing", variant: "danger" },
  submitted: { label: "Submitted", variant: "info" },
  under_review: { label: "Under review", variant: "warning" },
  accepted: { label: "Accepted", variant: "teal" },
  changes_requested: { label: "Changes requested", variant: "danger" },
};

export default function CompliancePage() {
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;
  const canReviewDocs =
    activeOrg?.role === "buyer" || activeOrg?.role === "admin";

  const [records, setRecords] = useState<OrderComplianceRecord[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [uploadTarget, setUploadTarget] = useState<TradeDocumentItem | null>(
    null,
  );
  const [sampleFileName, setSampleFileName] = useState("");
  const [reviewTarget, setReviewTarget] = useState<TradeDocumentItem | null>(
    null,
  );
  const [reviewNotes, setReviewNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session || !activeOrg) return;
    const controller = new AbortController();

    fetchOrderCompliances({
      viewerOrganization: activeOrg,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        setRecords(res);
        setSelectedOrderId((prev) =>
          prev && res.some((r) => r.orderId === prev)
            ? prev
            : (res[0]?.orderId ?? ""),
        );
        setErrorMessage(null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError && err.status === 401) {
          signOut("expired");
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to load compliance.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [session, activeOrg, reloadTick, signOut]);

  const activeRecord = records.find((r) => r.orderId === selectedOrderId);

  async function handleUploadMetadata() {
    if (!session || !activeOrg || !activeRecord || !uploadTarget) return;
    if (!sampleFileName.trim()) {
      setActionError("Provide a synthetic document filename.");
      return;
    }
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await submitTradeDocumentMetadata({
        orderId: activeRecord.orderId,
        documentId: uploadTarget.id,
        fileName: sampleFileName.trim(),
        actorOrg: activeOrg,
        token: session.accessToken,
      });
      setUploadTarget(null);
      setSampleFileName("");
      setActionSuccess(
        "Document metadata submitted as a new version. Authorized human review is required before acceptance.",
      );
      setReloadTick((t) => t + 1);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Document submission failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(status: "accepted" | "changes_requested") {
    if (!session || !activeOrg || !activeRecord || !reviewTarget) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await reviewTradeDocument({
        orderId: activeRecord.orderId,
        documentId: reviewTarget.id,
        reviewStatus: status,
        reviewerNotes: reviewNotes.trim(),
        actorOrg: activeOrg,
        token: session.accessToken,
      });
      setReviewTarget(null);
      setReviewNotes("");
      setActionSuccess(`Document marked as ${status.replace("_", " ")}.`);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Document review failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Compliance &amp; Documents
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Inspect screening statuses, HS classification readiness, and
            versioned trade document checklists.
          </p>
        </div>

        {records.length > 0 && (
          <select
            aria-label="Select order for compliance"
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900"
          >
            {records.map((r) => (
              <option key={r.orderId} value={r.orderId}>
                {r.orderReference} — {r.productName}
              </option>
            ))}
          </select>
        )}
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : errorMessage ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <AlertTriangle className="h-8 w-8 text-rose-600" />
            <p className="mt-2 text-sm text-[#64748B]">{errorMessage}</p>
            <Button
              variant="outline"
              onClick={() => setReloadTick((t) => t + 1)}
              className="mt-4"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : !activeRecord ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-[#64748B]">
            No compliance records available for your organization.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Document Checklist */}
          <div className="space-y-6 lg:col-span-8">
            <Card>
              <CardHeader className="border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <FileText className="h-4 w-4 text-[#142942]" />
                  <h2 className="text-base font-semibold text-slate-900">
                    Document checklist ({activeRecord.orderReference})
                  </h2>
                  <Badge variant="neutral">{activeRecord.provenance}</Badge>
                </div>
                <span className="text-xs text-[#64748B]">
                  {activeRecord.buyerOrgName} ↔ {activeRecord.supplierOrgName}
                </span>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-[#64748B]">
                        <th className="py-2.5 pr-3 pl-5 font-medium">
                          Document
                        </th>
                        <th className="py-2.5 pr-3 font-medium">Rule</th>
                        <th className="py-2.5 pr-3 font-medium">Status</th>
                        <th className="py-2.5 pr-3 font-medium">Version</th>
                        <th className="py-2.5 pr-3 font-medium">Submitted</th>
                        <th className="py-2.5 pr-5 text-right font-medium">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeRecord.documents.map((doc) => {
                        const badge = DOC_BADGE[doc.reviewStatus];
                        return (
                          <tr key={doc.id} className="hover:bg-slate-50/60">
                            <td className="py-3 pr-3 pl-5">
                              <span className="font-medium text-slate-900">
                                {doc.documentType}
                              </span>
                              {doc.fileName && (
                                <span className="block font-mono text-[11px] text-[#64748B]">
                                  {doc.fileName}
                                </span>
                              )}
                              {doc.reviewerNotes && (
                                <span className="block text-[11px] text-slate-600">
                                  Note: {doc.reviewerNotes}
                                </span>
                              )}
                            </td>
                            <td className="py-3 pr-3 text-[#64748B] capitalize">
                              {doc.requirement.replace("_", " ")}
                            </td>
                            <td className="py-3 pr-3">
                              <Badge variant={badge.variant}>
                                {badge.label}
                              </Badge>
                            </td>
                            <td className="py-3 pr-3 text-slate-700">
                              {doc.version > 0 ? `v${doc.version}` : "—"}
                            </td>
                            <td className="py-3 pr-3 text-[#64748B]">
                              {doc.submittedAtIso
                                ? doc.submittedAtIso.slice(0, 10)
                                : "—"}
                            </td>
                            <td className="py-3 pr-5 text-right whitespace-nowrap">
                              <div className="inline-flex gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setUploadTarget(doc);
                                    setSampleFileName(
                                      `${doc.documentType.replace(/[^A-Za-z0-9]/g, "-")}-v${doc.version + 1}-sample.pdf`,
                                    );
                                    setActionError(null);
                                  }}
                                >
                                  <Upload className="h-3 w-3" />
                                  {doc.version > 0 ? "New version" : "Submit"}
                                </Button>
                                {canReviewDocs &&
                                  doc.reviewStatus !== "missing" && (
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      onClick={() => {
                                        setReviewTarget(doc);
                                        setReviewNotes(doc.reviewerNotes ?? "");
                                        setActionError(null);
                                      }}
                                    >
                                      Review
                                    </Button>
                                  )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* AI Compliance Boundary */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-[#64748B]">
              <span>
                AI document evidence assistance routes to AI Workspace. Agents
                never alter official compliance decisions.
              </span>
              <AiContextLink
                workflow="document_review"
                label="Review document evidence"
                entityRef={activeRecord.orderReference}
              />
            </div>
          </div>

          {/* Right: Screening & Checks */}
          <div className="space-y-6 lg:col-span-4">
            <Card>
              <CardHeader className="border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  <h2 className="text-base font-semibold text-slate-900">
                    Screening &amp; checks
                  </h2>
                </div>
                <Badge variant={CHECK_BADGE[activeRecord.overallStatus].variant}>
                  {CHECK_BADGE[activeRecord.overallStatus].label}
                </Badge>
              </CardHeader>
              <CardContent className="pt-4 space-y-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="font-medium text-slate-800">
                    HS-code candidate:{" "}
                    <span className="font-mono">
                      {activeRecord.hsCodeCandidate ?? "Not assigned"}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[#64748B]">
                    {activeRecord.hsCodeConfirmed
                      ? "Confirmed"
                      : "Pending authorized customs review"}
                  </p>
                </div>

                {activeRecord.checks.map((chk) => {
                  const meta = CHECK_BADGE[chk.status];
                  return (
                    <div
                      key={chk.id}
                      className="rounded-lg border border-slate-100 bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {chk.name}
                        </span>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <p className="mt-1 text-[#64748B]">{chk.detail}</p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Source: {chk.source}
                        {chk.checkedAtIso
                          ? ` • ${chk.checkedAtIso.slice(0, 10)}`
                          : ""}
                      </p>
                    </div>
                  );
                })}

                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-amber-950">
                  <p className="font-semibold">Unresolved &amp; missing items</p>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {activeRecord.missingInformation.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                    {activeRecord.unresolvedRisks.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11px] text-amber-900">
                    Demo verification and uploaded documents do not constitute
                    legal authorization to trade.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Submit synthetic metadata modal */}
      {uploadTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Submit {uploadTarget.documentType} (v{uploadTarget.version + 1})
            </h2>
            <p className="text-xs text-[#64748B]">
              Demo mode records synthetic metadata only. Do not enter real
              identity or confidential banking files.
            </p>
            <div>
              <label
                htmlFor="doc-filename"
                className="block text-xs font-medium text-slate-700"
              >
                Sample file name *
              </label>
              <input
                id="doc-filename"
                type="text"
                value={sampleFileName}
                onChange={(e) => setSampleFileName(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setUploadTarget(null)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button onClick={() => void handleUploadMetadata()} disabled={busy}>
                {busy ? "Submitting..." : "Submit metadata"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Review modal */}
      {reviewTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Review {reviewTarget.documentType} (v{reviewTarget.version})
            </h2>
            <p className="font-mono text-xs text-[#64748B]">
              {reviewTarget.fileName}
            </p>
            <div>
              <label
                htmlFor="doc-notes"
                className="block text-xs font-medium text-slate-700"
              >
                Reviewer notes
              </label>
              <textarea
                id="doc-notes"
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Add compliance review notes..."
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setReviewTarget(null)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                variant="outline"
                onClick={() => void handleReview("changes_requested")}
                disabled={busy}
              >
                Request changes
              </Button>
              <Button
                variant="primary"
                onClick={() => void handleReview("accepted")}
                disabled={busy}
              >
                Accept document
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
