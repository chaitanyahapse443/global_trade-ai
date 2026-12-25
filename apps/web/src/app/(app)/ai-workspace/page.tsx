"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Play,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  fetchAgentApprovals,
  fetchAgentRuns,
  startAgentRun,
} from "@/lib/api/ai-workspace";
import { ApiClientError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { AI_WORKFLOW_CATALOG } from "@/lib/fixtures/ai-workspace";
import type {
  AgentApprovalRequest,
  AgentRunRecord,
  AgentRunStatus,
  AiWorkflowType,
} from "@/lib/types/platform";

const RUN_STATUS_BADGE: Record<
  AgentRunStatus,
  { label: string; variant: "neutral" | "info" | "warning" | "teal" | "danger" }
> = {
  queued: { label: "Queued", variant: "neutral" },
  running: { label: "Running", variant: "info" },
  awaiting_approval: { label: "Awaiting review", variant: "warning" },
  completed: { label: "Completed", variant: "teal" },
  failed: { label: "Failed", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "neutral" },
};

export default function AiWorkspacePage() {
  const router = useRouter();
  const { session, apiMode, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [workflowType, setWorkflowType] = useState<AiWorkflowType>(() => {
    if (typeof window === "undefined") return "market_research";
    const wf = new URLSearchParams(window.location.search).get("workflow");
    const valid = AI_WORKFLOW_CATALOG.some((w) => w.id === wf);
    return valid ? (wf as AiWorkflowType) : "market_research";
  });

  const [productOrCategory, setProductOrCategory] = useState(() => {
    if (typeof window === "undefined") return "Cotton T-shirts";
    return (
      new URLSearchParams(window.location.search).get("context") ??
      "Cotton T-shirts"
    );
  });
  const [hsCode, setHsCode] = useState("6109");
  const [originCountry, setOriginCountry] = useState("IN");
  const [destinationCountry, setDestinationCountry] = useState("DE");
  const [partnerDirection, setPartnerDirection] = useState<"supplier" | "buyer">(
    "supplier",
  );
  const [targetEntityRef, setTargetEntityRef] = useState(() => {
    if (typeof window === "undefined") return "ORD-2026-001";
    return (
      new URLSearchParams(window.location.search).get("entityRef") ??
      "ORD-2026-001"
    );
  });
  const [concernOrConstraints, setConcernOrConstraints] = useState("");

  const [runs, setRuns] = useState<AgentRunRecord[]>([]);
  const [approvals, setApprovals] = useState<AgentApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session || !activeOrg) return;
    const controller = new AbortController();

    Promise.all([
      fetchAgentRuns({
        viewerOrganization: activeOrg,
        token: session.accessToken,
        signal: controller.signal,
      }),
      fetchAgentApprovals({
        viewerOrganization: activeOrg,
        token: session.accessToken,
        signal: controller.signal,
      }),
    ])
      .then(([runsRes, approvalsRes]) => {
        if (controller.signal.aborted) return;
        setRuns(runsRes);
        setApprovals(approvalsRes);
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
              : "AI Workspace service is unavailable.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [session, activeOrg, reloadTick, signOut]);

  const selectedWorkflow = AI_WORKFLOW_CATALOG.find(
    (w) => w.id === workflowType,
  );
  const isWorkflowSupported =
    apiMode === "mock"
      ? Boolean(selectedWorkflow?.supportedInRecordedDemo)
      : Boolean(selectedWorkflow?.supportedInApiMode);

  async function handleStartRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !activeOrg) return;
    setFormError(null);

    if (!isWorkflowSupported) {
      setFormError(
        "The selected workflow is not connected in this environment.",
      );
      return;
    }

    if (
      (workflowType === "market_research" ||
        workflowType === "partner_recommendations") &&
      !productOrCategory.trim()
    ) {
      setFormError("Product or category is required.");
      return;
    }

    if (
      (workflowType === "trade_risk" ||
        workflowType === "negotiation_assistance") &&
      !targetEntityRef.trim()
    ) {
      setFormError("Target order or RFQ reference is required.");
      return;
    }

    const contextLabel =
      workflowType === "market_research"
        ? `${productOrCategory.trim()} • ${originCountry} → ${destinationCountry || "Global"}`
        : workflowType === "partner_recommendations"
          ? `${partnerDirection === "supplier" ? "Suppliers" : "Buyers"} for ${productOrCategory.trim()}`
          : `${targetEntityRef.trim()}${concernOrConstraints.trim() ? ` • ${concernOrConstraints.trim()}` : ""}`;

    setSubmitting(true);
    try {
      const created = await startAgentRun({
        input: {
          workflowType,
          contextLabel,
          targetEntityRef:
            workflowType === "trade_risk" ||
            workflowType === "negotiation_assistance"
              ? targetEntityRef.trim()
              : undefined,
          parameters: {
            productOrCategory: productOrCategory.trim(),
            hsCode: hsCode.trim(),
            originCountry: originCountry.trim().toUpperCase(),
            destinationCountry: destinationCountry.trim().toUpperCase(),
            concernOrConstraints: concernOrConstraints.trim(),
          },
        },
        actorName: session.user.name,
        actorOrg: activeOrg,
        token: session.accessToken,
      });
      router.push(`/ai-workspace/runs/${created.id}`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to start workflow run.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const pendingApprovals = approvals.filter((a) => a.decision === "pending");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            AI Workspace
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Run structured trade workflows, inspect evidence-backed tool steps,
            and review draft recommendations.
          </p>
        </div>
        <Badge variant={apiMode === "mock" ? "warning" : "teal"}>
          {apiMode === "mock"
            ? "Recorded Demo • No Live LLM"
            : "Gateway Mode"}
        </Badge>
      </div>

      {/* Availability / Recorded Demo Notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-slate-700">
        <Bot className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <span>
          {apiMode === "mock"
            ? "Recorded demo environment: No live LLM is connected. Runs produce deterministic recorded fixtures for UI and approval-workflow verification."
            : "Connected to authorized API gateway. Workflows run asynchronously through the backend intelligence service."}
        </span>
      </div>

      {/* Top Row: Start Workflow Form + Pending Approvals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Start new analysis{" "}
              {apiMode === "mock" ? "(Recorded demo)" : ""}
            </h2>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleStartRun} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="ai-workflow"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Workflow category
                  </label>
                  <select
                    id="ai-workflow"
                    value={workflowType}
                    onChange={(e) =>
                      setWorkflowType(e.target.value as AiWorkflowType)
                    }
                    className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {AI_WORKFLOW_CATALOG.map((wf) => {
                      const available =
                        apiMode === "mock"
                          ? wf.supportedInRecordedDemo
                          : wf.supportedInApiMode;
                      return (
                        <option key={wf.id} value={wf.id}>
                          {wf.label}
                          {!available ? " (Unavailable)" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {(workflowType === "market_research" ||
                  workflowType === "partner_recommendations") && (
                  <>
                    <div>
                      <label
                        htmlFor="ai-product"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Product or category *
                      </label>
                      <input
                        id="ai-product"
                        type="text"
                        value={productOrCategory}
                        onChange={(e) => setProductOrCategory(e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                      />
                    </div>

                    {workflowType === "market_research" ? (
                      <div>
                        <label
                          htmlFor="ai-hs"
                          className="block text-xs font-medium text-slate-700"
                        >
                          HS-code candidate
                        </label>
                        <input
                          id="ai-hs"
                          type="text"
                          value={hsCode}
                          onChange={(e) => setHsCode(e.target.value)}
                          className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                        />
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="ai-partner-dir"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Target partner type
                        </label>
                        <select
                          id="ai-partner-dir"
                          value={partnerDirection}
                          onChange={(e) =>
                            setPartnerDirection(
                              e.target.value as "supplier" | "buyer",
                            )
                          }
                          className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                        >
                          <option value="supplier">Suppliers</option>
                          <option value="buyer">Buyers</option>
                        </select>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="ai-origin"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Origin ISO
                      </label>
                      <input
                        id="ai-origin"
                        type="text"
                        maxLength={2}
                        value={originCountry}
                        onChange={(e) =>
                          setOriginCountry(e.target.value.toUpperCase())
                        }
                        className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase text-slate-900"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ai-dest"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Destination ISO (optional)
                      </label>
                      <input
                        id="ai-dest"
                        type="text"
                        maxLength={2}
                        value={destinationCountry}
                        onChange={(e) =>
                          setDestinationCountry(e.target.value.toUpperCase())
                        }
                        className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase text-slate-900"
                      />
                    </div>
                  </>
                )}

                {(workflowType === "trade_risk" ||
                  workflowType === "negotiation_assistance" ||
                  workflowType === "document_review" ||
                  workflowType === "shipment_assistance" ||
                  workflowType === "settlement_review") && (
                  <>
                    <div>
                      <label
                        htmlFor="ai-ref"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Target order / RFQ / shipment reference *
                      </label>
                      <input
                        id="ai-ref"
                        type="text"
                        value={targetEntityRef}
                        onChange={(e) => setTargetEntityRef(e.target.value)}
                        placeholder="ORD-2026-001 or RFQ-2026-001"
                        className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ai-concern"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Specific focus / constraints (optional)
                      </label>
                      <input
                        id="ai-concern"
                        type="text"
                        value={concernOrConstraints}
                        onChange={(e) =>
                          setConcernOrConstraints(e.target.value)
                        }
                        placeholder="e.g. Missing B/L, target price USD 2.45"
                        className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                  </>
                )}
              </div>

              {!isWorkflowSupported && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  This workflow is unavailable in the current environment until
                  the backend intelligence service endpoint is connected.
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                >
                  {formError}
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={submitting || !isWorkflowSupported}
                >
                  <Play className="h-4 w-4" />
                  {submitting
                    ? "Starting..."
                    : apiMode === "mock"
                      ? "Run recorded demo"
                      : "Run analysis"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Pending Human Reviews */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Pending human reviews
            </h2>
            <Badge variant={pendingApprovals.length > 0 ? "warning" : "teal"}>
              {pendingApprovals.length} pending
            </Badge>
          </CardHeader>
          <CardContent className="pt-4">
            {pendingApprovals.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center text-xs text-[#64748B]">
                <CheckCircle2 className="h-6 w-6 text-[#087F83]" />
                <p className="mt-2">No pending draft approvals.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {pendingApprovals.map((apr) => (
                  <li key={apr.id} className="py-2.5 first:pt-0 last:pb-0">
                    <Link
                      href={`/ai-workspace/runs/${apr.runId}`}
                      className="font-medium text-[#2563EB] hover:underline"
                    >
                      {apr.proposedAction}
                    </Link>
                    <p className="mt-0.5 text-[#64748B]">
                      {apr.targetEntityType}: {apr.targetEntityRef} •{" "}
                      {apr.resourceVersion}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Runs Table */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#142942]" />
            <h2 className="text-base font-semibold text-slate-900">
              Recent agent runs
            </h2>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setReloadTick((t) => t + 1)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="h-40 animate-pulse bg-slate-50" />
          ) : errorMessage ? (
            <div className="flex flex-col items-center py-10 text-center">
              <AlertTriangle className="h-7 w-7 text-rose-600" />
              <p className="mt-2 text-sm text-[#64748B]">{errorMessage}</p>
            </div>
          ) : runs.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#64748B]">
              No agent runs recorded for your organization yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-[#64748B]">
                    <th className="py-3 pr-3 pl-5">Run</th>
                    <th className="py-3 pr-4">Workflow</th>
                    <th className="py-3 pr-4">Context</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Provenance</th>
                    <th className="py-3 pr-4">Updated</th>
                    <th className="py-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {runs.map((run) => {
                    const meta = RUN_STATUS_BADGE[run.status];
                    const wfLabel =
                      AI_WORKFLOW_CATALOG.find((w) => w.id === run.workflowType)
                        ?.label ?? run.workflowType;

                    return (
                      <tr key={run.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3 pl-5 font-mono text-xs font-medium text-[#2563EB] whitespace-nowrap">
                          <Link
                            href={`/ai-workspace/runs/${run.id}`}
                            className="hover:underline"
                          >
                            {run.reference}
                          </Link>
                        </td>
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          {wfLabel}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-700">
                          {run.contextLabel}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <Badge variant="neutral">{run.provenance}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#64748B] whitespace-nowrap">
                          {run.updatedAtIso.slice(0, 16).replace("T", " ")}
                        </td>
                        <td className="py-3 pr-5 text-right whitespace-nowrap">
                          <Link
                            href={`/ai-workspace/runs/${run.id}`}
                            className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Open →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
