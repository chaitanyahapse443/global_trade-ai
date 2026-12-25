"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  PauseCircle,
  ShieldAlert,
} from "lucide-react";
import { AiContextLink } from "@/components/ai/ai-context-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import {
  approveSettlementMilestone,
  fetchSettlementById,
  simulateFunding,
  simulateMilestoneRelease,
  toggleSettlementFreeze,
} from "@/lib/api/transactions";
import { useAuth } from "@/lib/auth/auth-context";
import { formatMinorUnits } from "@/lib/fixtures/transactions";
import type {
  SandboxSettlementRecord,
  SettlementMilestone,
} from "@/lib/types/platform";

export default function SettlementDetailPage() {
  const params = useParams<{ id: string }>();
  const settlementId = params?.id ?? "";
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;
  const canApproveOrFund =
    activeOrg?.role === "buyer" || activeOrg?.role === "admin";

  const [settlement, setSettlement] = useState<SandboxSettlementRecord | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session || !activeOrg || !settlementId) return;
    const controller = new AbortController();

    fetchSettlementById({
      id: settlementId,
      viewerOrganization: activeOrg,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setSettlement(res);
          setErrorMessage(null);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError && err.status === 401) {
          signOut("expired");
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to load settlement.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [session, activeOrg, settlementId, reloadTick, signOut]);

  async function runAction(fn: () => Promise<SandboxSettlementRecord>, msg: string) {
    setBusy(true);
    setErrorMessage(null);
    setActionSuccess(null);
    try {
      const updated = await fn();
      setSettlement(updated);
      setActionSuccess(msg);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Action failed.");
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

  if (!settlement) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-600" />
          <p className="mt-2 text-sm text-[#64748B]">
            {errorMessage ?? "Settlement record not found."}
          </p>
          <Link
            href="/finance"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Finance
          </Link>
        </CardContent>
      </Card>
    );
  }

  const remainingMinor =
    settlement.agreedAmountMinorUnits - settlement.simulatedReleasedMinorUnits;

  function getEligibilityReason(ms: SettlementMilestone): string | null {
    if (!settlement) return "Unavailable";
    if (ms.releaseState === "released_simulated") return "Already released";
    if (settlement.hasActiveDispute) return "Active dispute freezes releases";
    if (settlement.hasActiveHold) return "Active hold freezes releases";
    if (
      settlement.simulatedReleasedMinorUnits + ms.amountMinorUnits >
      settlement.simulatedFundedMinorUnits
    ) {
      return "Simulated funding not confirmed";
    }
    if (!ms.prerequisiteMet) return ms.prerequisiteLabel;
    if (!ms.evidenceAvailable) return "Missing required evidence";
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/finance"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Finance
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Milestone settlement — {settlement.orderReference}
            </h1>
            <Badge variant="warning">{settlement.provenance}</Badge>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            {settlement.buyerOrgName} → {settlement.supplierOrgName}
          </p>
        </div>

        {canApproveOrFund &&
          settlement.simulatedFundedMinorUnits <
            settlement.agreedAmountMinorUnits && (
            <Button
              disabled={busy}
              onClick={() =>
                activeOrg &&
                void runAction(
                  () =>
                    simulateFunding({
                      settlementId: settlement.id,
                      actorOrg: activeOrg,
                    }),
                  "Simulated funding recorded in sandbox ledger.",
                )
              }
            >
              Simulate funding ({formatMinorUnits(settlement.agreedAmountMinorUnits, settlement.currency)})
            </Button>
          )}
      </div>

      {/* Explicit Sandbox Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-950">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <span>
          <strong className="font-semibold">
            Sandbox — no real money:
          </strong>{" "}
          This is a simulation environment for workflow testing only. No real
          funds, bank transfers, card collection, or regulated escrow custody
          occur.
        </span>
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

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#64748B]">Agreed amount</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {formatMinorUnits(
                settlement.agreedAmountMinorUnits,
                settlement.currency,
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#64748B]">
              Simulated funded
            </p>
            <p className="mt-1 text-xl font-semibold text-[#087F83]">
              {formatMinorUnits(
                settlement.simulatedFundedMinorUnits,
                settlement.currency,
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#64748B]">
              Released (simulation)
            </p>
            <p className="mt-1 text-xl font-semibold text-[#2563EB]">
              {formatMinorUnits(
                settlement.simulatedReleasedMinorUnits,
                settlement.currency,
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#64748B]">
              Remaining balance
            </p>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {formatMinorUnits(remainingMinor, settlement.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Milestones Table */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Settlement milestones (30 / 50 / 20 schedule)
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[#64748B]">
                  <th className="py-2.5 pr-3 pl-5">#</th>
                  <th className="py-2.5 pr-4">Milestone</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Required evidence</th>
                  <th className="py-2.5 pr-4">Approval / Status</th>
                  <th className="py-2.5 pr-5 text-right">Human action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {settlement.milestones.map((ms) => {
                  const block = getEligibilityReason(ms);
                  return (
                    <tr key={ms.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 pr-3 pl-5 font-medium text-slate-700">
                        {ms.sequence}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="font-semibold text-slate-900">
                          {ms.title}
                        </span>
                        <span className="block text-[#64748B]">
                          {ms.percentage}% of agreed amount
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                        {ms.amountFormatted}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="text-slate-800">
                          {ms.requiredEvidence}
                        </span>
                        <span className="block text-[#64748B]">
                          {ms.evidenceAvailable
                            ? `Evidence: ${ms.evidenceLabel ?? "Available"}`
                            : "Missing required evidence"}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge
                          variant={
                            ms.releaseState === "released_simulated"
                              ? "teal"
                              : ms.approvalState === "approved"
                                ? "info"
                                : "neutral"
                          }
                        >
                          {ms.releaseState.replace(/_/g, " ")}
                        </Badge>
                        {ms.approverName && (
                          <span className="mt-1 block text-[11px] text-[#64748B]">
                            Approved by {ms.approverName}
                          </span>
                        )}
                        {block && ms.releaseState !== "released_simulated" && (
                          <span className="mt-1 block text-[11px] text-amber-800">
                            Blocked: {block}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-5 text-right whitespace-nowrap">
                        {ms.releaseState === "released_simulated" ? (
                          <span className="text-[#087F83] font-medium">
                            Released (sim)
                          </span>
                        ) : !canApproveOrFund ? (
                          <span className="text-[#64748B]">
                            Buyer / Admin only
                          </span>
                        ) : ms.approvalState !== "approved" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy || Boolean(block)}
                            title={block ?? "Approve milestone"}
                            onClick={() =>
                              activeOrg &&
                              session &&
                              void runAction(
                                () =>
                                  approveSettlementMilestone({
                                    settlementId: settlement.id,
                                    milestoneId: ms.id,
                                    actorName: session.user.name,
                                    actorOrg: activeOrg,
                                    token: session.accessToken,
                                  }),
                                `Milestone ${ms.sequence} approved.`,
                              )
                            }
                          >
                            Approve
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={busy || Boolean(block)}
                            title={block ?? "Simulate release"}
                            onClick={() =>
                              activeOrg &&
                              session &&
                              void runAction(
                                () =>
                                  simulateMilestoneRelease({
                                    settlementId: settlement.id,
                                    milestoneId: ms.id,
                                    actorOrg: activeOrg,
                                    token: session.accessToken,
                                  }),
                                `Simulated release completed for Milestone ${ms.sequence}.`,
                              )
                            }
                          >
                            Simulate release
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* History + Dispute/Hold + AI boundary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Transaction history (simulation)
            </h2>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="divide-y divide-slate-100 text-xs">
              {settlement.history.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {ev.eventType}
                    </p>
                    <p className="text-[#64748B]">{ev.details}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {ev.amountFormatted && (
                      <p className="font-semibold text-slate-900">
                        {ev.amountFormatted}
                      </p>
                    )}
                    <p className="text-[11px] text-[#64748B]">
                      {ev.timestampIso.slice(0, 16).replace("T", " ")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Dispute &amp; hold controls
                </h2>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              <p className="text-[#64748B]">
                Active disputes or holds pause all milestone approvals and
                simulated releases until resolved.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    activeOrg &&
                    void runAction(
                      () =>
                        toggleSettlementFreeze({
                          settlementId: settlement.id,
                          kind: "dispute",
                          reason: "Evidence discrepancy raised for review",
                          actorOrg: activeOrg,
                        }),
                      settlement.hasActiveDispute
                        ? "Dispute resolved."
                        : "Dispute raised; releases frozen.",
                    )
                  }
                >
                  {settlement.hasActiveDispute
                    ? "Resolve dispute"
                    : "Raise dispute"}
                </Button>

                {canApproveOrFund && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      activeOrg &&
                      void runAction(
                        () =>
                          toggleSettlementFreeze({
                            settlementId: settlement.id,
                            kind: "hold",
                            reason: "Manual compliance hold placed",
                            actorOrg: activeOrg,
                          }),
                        settlement.hasActiveHold
                          ? "Hold lifted."
                          : "Hold placed; releases frozen.",
                      )
                    }
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    {settlement.hasActiveHold ? "Lift hold" : "Place hold"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-[#64748B]">
            <span>Settlement evidence review routes to AI Workspace.</span>
            <AiContextLink
              workflow="settlement_review"
              label="Review milestone evidence"
              entityRef={settlement.orderReference}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
