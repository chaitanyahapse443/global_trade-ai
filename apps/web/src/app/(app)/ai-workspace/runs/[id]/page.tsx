"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Database,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  cancelAgentRun,
  fetchAgentRunById,
  submitApprovalDecision,
} from "@/lib/api/ai-workspace";
import { ApiClientError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { AI_WORKFLOW_CATALOG } from "@/lib/fixtures/ai-workspace";
import type {
  AgentApprovalDecision,
  AgentRunRecord,
} from "@/lib/types/platform";

export default function AgentRunDetailPage() {
  const params = useParams<{ id: string }>();
  const runId = params?.id ?? "";
  const { session, apiMode, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [run, setRun] = useState<AgentRunRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState("");
  const [reviewerNotes, setReviewerNotes] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session || !activeOrg || !runId) return;
    const controller = new AbortController();

    fetchAgentRunById({
      runId,
      viewerOrganization: activeOrg,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        setRun(res);
        setDraftNote((prev) => prev || res.approvalRequest?.draftNote || "");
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
              : "Unable to load agent run.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [session, activeOrg, runId, reloadTick, signOut]);

  // Bounded polling ONLY while run is actively queued/running; stops on terminal states.
  useEffect(() => {
    if (!run || (run.status !== "queued" && run.status !== "running")) return;
    const timer = window.setInterval(() => {
      setReloadTick((t) => t + 1);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [run]);

  async function handleCancel() {
    if (!session || !activeOrg || !run) return;
    setBusy(true);
    setErrorMessage(null);
    try {
      const updated = await cancelAgentRun({
        runId: run.id,
        actorOrg: activeOrg,
        token: session.accessToken,
      });
      setRun(updated);
      setActionSuccess("Agent run cancelled.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to cancel run.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDecision(
    decision: Exclude<AgentApprovalDecision, "pending">,
  ) {
    if (!session || !activeOrg || !run?.approvalRequest) return;
    setBusy(true);
    setErrorMessage(null);
    setActionSuccess(null);
    try {
      const updated = await submitApprovalDecision({
        approvalId: run.approvalRequest.id,
        decision,
        draftNote,
        reviewerNotes: reviewerNotes.trim(),
        actorName: session.user.name,
        actorOrg: activeOrg,
        token: session.accessToken,
      });
      setRun(updated);
      setActionSuccess(`Human review decision recorded: ${decision}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to record decision.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-6 w-44 animate-pulse rounded bg-slate-200" />
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (!run) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            Agent run unavailable
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {errorMessage ?? "Run not found."}
          </p>
          <Link
            href="/ai-workspace"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to AI Workspace
          </Link>
        </CardContent>
      </Card>
    );
  }

  const wfLabel =
    AI_WORKFLOW_CATALOG.find((w) => w.id === run.workflowType)?.label ??
    run.workflowType;
  const isTerminal =
    run.status === "completed" ||
    run.status === "failed" ||
    run.status === "cancelled";
  const apr = run.approvalRequest;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/ai-workspace"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to AI Workspace
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Run {run.reference}
            </h1>
            <Badge
              variant={
                run.status === "completed"
                  ? "teal"
                  : run.status === "awaiting_approval"
                    ? "warning"
                    : "neutral"
              }
            >
              {run.status.replace("_", " ")}
            </Badge>
            <Badge variant="danger">{run.provenance} — not live model output</Badge>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            {wfLabel} • {run.contextLabel} • Initiated by {run.initiatedBy}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setReloadTick((t) => t + 1)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          {!isTerminal && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => void handleCancel()}
            >
              Cancel run
            </Button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {errorMessage}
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

      {/* 3-Column Execution, Results, and Evidence */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Execution Timeline */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Execution timeline
            </h2>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="space-y-3 text-xs">
              {run.steps.map((step) => (
                <li key={step.id} className="flex items-start gap-2.5">
                  {step.status === "completed" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#087F83]" />
                  ) : step.status === "waiting" ? (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{step.label}</p>
                    <p className="text-[#64748B]">{step.detail}</p>
                    {step.timestampIso && (
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {step.timestampIso.slice(0, 19).replace("T", " ")} UTC
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Result Summary & Findings */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Result summary
            </h2>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs">
            <p className="text-slate-700 leading-relaxed">
              {run.resultSummary}
            </p>

            {run.findings.map((f) => (
              <div
                key={f.title}
                className={`rounded-lg border p-3 ${
                  f.severity === "danger"
                    ? "border-rose-200 bg-rose-50/70"
                    : f.severity === "warning"
                      ? "border-amber-200 bg-amber-50/70"
                      : "border-slate-200 bg-slate-50/70"
                }`}
              >
                <p className="font-semibold text-slate-900">{f.title}</p>
                <p className="mt-0.5 text-slate-700">{f.detail}</p>
              </div>
            ))}

            {run.warningsAndLimitations.length > 0 && (
              <div className="border-t border-slate-100 pt-2 text-[#64748B]">
                <p className="font-semibold text-slate-800">Limitations</p>
                <ul className="mt-1 list-disc pl-4 space-y-0.5">
                  {run.warningsAndLimitations.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Evidence Records */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#142942]" />
              <h2 className="text-base font-semibold text-slate-900">
                Evidence records
              </h2>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs">
            {run.evidenceReferences.map((ev) => (
              <div
                key={ev.sourceId}
                className="rounded-lg border border-slate-200 bg-white p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {ev.sourceName}
                  </span>
                  <Badge variant="neutral">{ev.mode}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Retrieved: {ev.retrievedAtIso.slice(0, 16).replace("T", " ")}{" "}
                  UTC
                </p>
              </div>
            ))}

            {run.missingInformation.length > 0 && (
              <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-rose-900">
                <p className="font-semibold">Missing information</p>
                <ul className="mt-1 list-disc pl-4 space-y-0.5">
                  {run.missingInformation.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Human-in-the-loop Approval Panel */}
      {apr && (
        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Human review — {apr.proposedAction}
              </h2>
              <Badge
                variant={
                  apr.decision === "approved"
                    ? "teal"
                    : apr.decision === "rejected"
                      ? "danger"
                      : "warning"
                }
              >
                {apr.decision.replace("_", " ")}
              </Badge>
            </div>
            <span className="text-xs text-[#64748B]">
              {apr.targetEntityType}: {apr.targetEntityRef} (
              {apr.resourceVersion})
            </span>
          </CardHeader>

          <CardContent className="pt-4 space-y-4 text-xs">
            <p className="text-slate-700">
              <strong className="text-slate-900">Expected consequences:</strong>{" "}
              {apr.expectedConsequences}
            </p>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label
                  htmlFor="apr-draft"
                  className="block font-medium text-slate-700"
                >
                  Draft recommendation (editable)
                </label>
                <textarea
                  id="apr-draft"
                  rows={3}
                  disabled={apr.decision !== "pending"}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="apr-notes"
                  className="block font-medium text-slate-700"
                >
                  Reviewer notes
                </label>
                <textarea
                  id="apr-notes"
                  rows={3}
                  disabled={apr.decision !== "pending"}
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  placeholder="Optional justification or requested changes..."
                  className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 disabled:bg-slate-50"
                />
              </div>
            </div>

            {apr.decision !== "pending" ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[#64748B]">
                  Decision recorded by{" "}
                  <strong className="text-slate-900">{apr.approverName}</strong>{" "}
                  on {apr.decidedAtIso?.slice(0, 16).replace("T", " ")} UTC.
                </p>
                {apiMode === "mock" &&
                  apr.decision === "approved" &&
                  apr.workflowType === "negotiation_assistance" &&
                  run.targetEntityId && (
                    <Link
                      href={`/rfqs/${encodeURIComponent(run.targetEntityId)}?approvedRunId=${encodeURIComponent(run.id)}`}
                      className="font-medium text-[#2563EB] hover:underline"
                    >
                      Review in RFQ Negotiation →
                    </Link>
                  )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <p className="text-[#64748B]">
                  Approving a draft does not grant official trade clearance,
                  accept a binding quote, or release funds.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void handleDecision("changes_requested")}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Request changes
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void handleDecision("rejected")}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={busy}
                    onClick={() => void handleDecision("approved")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve draft
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
