"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { fetchAdminStore, reviewAdminVerification } from "@/lib/api/admin";
import { fetchAgentApprovals } from "@/lib/api/ai-workspace";
import { ApiClientError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import type { MockAdminStore } from "@/lib/fixtures/admin";
import type {
  AdminVerificationItem,
  AgentApprovalRequest,
} from "@/lib/types/platform";

type AdminTab = "verifications" | "approvals" | "audit";

export default function AdministrationPage() {
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [tab, setTab] = useState<AdminTab>("verifications");
  const [adminStore, setAdminStore] = useState<MockAdminStore | null>(null);
  const [approvals, setApprovals] = useState<AgentApprovalRequest[]>([]);
  const [selectedVerId, setSelectedVerId] = useState<string>("");
  const [reviewerNote, setReviewerNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !activeOrg || activeOrg.role !== "admin") return;

    const controller = new AbortController();
    Promise.all([
      fetchAdminStore({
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
      .then(([storeRes, aprRes]) => {
        if (controller.signal.aborted) return;
        setAdminStore(storeRes);
        setApprovals(aprRes);
        setSelectedVerId((prev) =>
          prev || storeRes.verifications[0]?.id || "",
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
          err instanceof Error ? err.message : "Unable to load administration.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [session, activeOrg, signOut]);

  if (activeOrg?.role !== "admin") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <ShieldAlert className="h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            Administrator access required
          </h1>
          <p className="mt-1 max-w-md text-sm text-[#64748B]">
            This workspace is restricted to authorized platform administrators.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Return to Overview
          </Link>
        </CardContent>
      </Card>
    );
  }

  async function handleVerificationDecision(
    item: AdminVerificationItem,
    decision: Exclude<AdminVerificationItem["status"], "pending_review">,
  ) {
    if (!session || !activeOrg) return;
    setBusy(true);
    setErrorMessage(null);
    setActionSuccess(null);
    try {
      const updated = await reviewAdminVerification({
        verificationId: item.id,
        decision,
        reviewerNote: reviewerNote.trim(),
        actorName: session.user.name,
        actorOrg: activeOrg,
        token: session.accessToken,
      });
      setAdminStore(updated);
      setReviewerNote("");
      setActionSuccess(
        `Verification for ${item.organizationName} marked ${decision.replace("_", " ")}.`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to submit decision.",
      );
    } finally {
      setBusy(false);
    }
  }

  const selectedVerification = adminStore?.verifications.find(
    (v) => v.id === selectedVerId,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Administration
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Organization verification review queue, agent approvals, and audit
            activity log.
          </p>
        </div>
        <Badge variant="warning">Simulated Admin Records</Badge>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {(
          [
            { id: "verifications", label: "Verification queue" },
            { id: "approvals", label: "Agent approvals" },
            { id: "audit", label: "Audit activity" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium ${
              tab === t.id
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#64748B] hover:text-slate-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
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

      {loading || !adminStore ? (
        <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : tab === "verifications" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Organization verification queue
              </h2>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[#64748B]">
                      <th className="py-2.5 pr-3 pl-5">Organization</th>
                      <th className="py-2.5 pr-3">Submitted</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 pr-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {adminStore.verifications.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/60">
                        <td className="py-3 pr-3 pl-5 font-medium text-slate-900">
                          {v.organizationName} ({v.countryCode})
                        </td>
                        <td className="py-3 pr-3 text-[#64748B]">
                          {v.submittedAtIso.slice(0, 10)}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge
                            variant={
                              v.status === "approved"
                                ? "teal"
                                : v.status === "rejected"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            {v.status.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="py-3 pr-5 text-right">
                          <Button
                            size="sm"
                            variant={
                              selectedVerId === v.id ? "secondary" : "outline"
                            }
                            onClick={() => setSelectedVerId(v.id)}
                          >
                            Inspect
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Evidence review
              </h2>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 text-xs">
              {!selectedVerification ? (
                <p className="text-[#64748B]">
                  Select a verification item to inspect evidence.
                </p>
              ) : (
                <>
                  <div>
                    <p className="font-semibold text-slate-900">
                      {selectedVerification.organizationName}
                    </p>
                    <p className="text-[#64748B]">
                      Submitted {selectedVerification.submittedAtIso.slice(0, 10)}
                    </p>
                  </div>

                  <div>
                    <p className="font-medium text-slate-700">
                      Submitted evidence (demo metadata)
                    </p>
                    <ul className="mt-1 space-y-1 text-[#64748B]">
                      {selectedVerification.evidenceFiles.map((f) => (
                        <li key={f}>• {f}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-note"
                      className="block font-medium text-slate-700"
                    >
                      Reviewer note
                    </label>
                    <textarea
                      id="admin-note"
                      rows={3}
                      value={reviewerNote}
                      onChange={(e) => setReviewerNote(e.target.value)}
                      placeholder="Add verification decision rationale..."
                      className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>

                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void handleVerificationDecision(
                          selectedVerification,
                          "changes_requested",
                        )
                      }
                    >
                      Request changes
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void handleVerificationDecision(
                          selectedVerification,
                          "rejected",
                        )
                      }
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={busy}
                      onClick={() =>
                        void handleVerificationDecision(
                          selectedVerification,
                          "approved",
                        )
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      ) : tab === "approvals" ? (
        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Agent approval queue
            </h2>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[#64748B]">
                    <th className="py-2.5 pr-3 pl-5">Proposed action</th>
                    <th className="py-2.5 pr-3">Target</th>
                    <th className="py-2.5 pr-3">Decision</th>
                    <th className="py-2.5 pr-5 text-right">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {approvals.map((apr) => (
                    <tr key={apr.id} className="hover:bg-slate-50/60">
                      <td className="py-3 pr-3 pl-5 font-medium text-slate-900">
                        {apr.proposedAction}
                      </td>
                      <td className="py-3 pr-3 text-[#64748B]">
                        {apr.targetEntityType}: {apr.targetEntityRef}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge
                          variant={
                            apr.decision === "approved"
                              ? "teal"
                              : apr.decision === "pending"
                                ? "warning"
                                : "neutral"
                          }
                        >
                          {apr.decision.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="py-3 pr-5 text-right">
                        <Link
                          href={`/ai-workspace/runs/${apr.runId}`}
                          className="font-medium text-[#2563EB] hover:underline"
                        >
                          Review run →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#142942]" />
              <h2 className="text-base font-semibold text-slate-900">
                Audit activity (Simulated records)
              </h2>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[#64748B]">
                    <th className="py-2.5 pr-3 pl-5">Actor</th>
                    <th className="py-2.5 pr-3">Action</th>
                    <th className="py-2.5 pr-3">Resource</th>
                    <th className="py-2.5 pr-3">Outcome</th>
                    <th className="py-2.5 pr-3">Request ID</th>
                    <th className="py-2.5 pr-5 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {adminStore.auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/60">
                      <td className="py-3 pr-3 pl-5 font-medium text-slate-900">
                        {log.actor}
                      </td>
                      <td className="py-3 pr-3 text-slate-700">{log.action}</td>
                      <td className="py-3 pr-3 text-[#2563EB]">
                        {log.resourceRef}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge variant="neutral">{log.outcome}</Badge>
                      </td>
                      <td className="py-3 pr-3 font-mono text-[#64748B]">
                        {log.requestId}
                      </td>
                      <td className="py-3 pr-5 text-right text-[#64748B] whitespace-nowrap">
                        {log.timestampIso.slice(0, 16).replace("T", " ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
