"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Landmark, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import { fetchSettlements } from "@/lib/api/transactions";
import { useAuth } from "@/lib/auth/auth-context";
import { formatMinorUnits } from "@/lib/fixtures/transactions";
import type { SandboxSettlementRecord } from "@/lib/types/platform";

export default function FinancePage() {
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [settlements, setSettlements] = useState<SandboxSettlementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session || !activeOrg) return;
    const controller = new AbortController();

    fetchSettlements({
      viewerOrganization: activeOrg,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setSettlements(res);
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
          err instanceof Error ? err.message : "Unable to load settlements.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [session, activeOrg, reloadTick, signOut]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Finance &amp; Sandbox Settlement
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Simulated milestone-based settlement schedules. No real funds, bank
          transfers, or regulated escrow custody are active.
        </p>
      </div>

      {loading ? (
        <div className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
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
      ) : settlements.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Landmark className="h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No sandbox settlements found
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Settlement schedules are initialized when orders are confirmed.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-[#64748B]">
                    <th className="py-3 pr-3 pl-5">Order</th>
                    <th className="py-3 pr-4">Parties</th>
                    <th className="py-3 pr-4">Agreed amount</th>
                    <th className="py-3 pr-4">Sim. funded</th>
                    <th className="py-3 pr-4">Sim. released</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {settlements.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3 pl-5 font-medium text-[#2563EB] whitespace-nowrap">
                        <Link
                          href={`/finance/${s.id}`}
                          className="hover:underline"
                        >
                          {s.orderReference}
                        </Link>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-700">
                        {s.buyerOrgName} → {s.supplierOrgName}
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                        {formatMinorUnits(s.agreedAmountMinorUnits, s.currency)}
                      </td>
                      <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                        {formatMinorUnits(
                          s.simulatedFundedMinorUnits,
                          s.currency,
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-[#087F83] font-medium whitespace-nowrap">
                        {formatMinorUnits(
                          s.simulatedReleasedMinorUnits,
                          s.currency,
                        )}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        {s.hasActiveDispute || s.hasActiveHold ? (
                          <Badge variant="danger">Frozen / Dispute</Badge>
                        ) : (
                          <Badge variant="warning">SANDBOX</Badge>
                        )}
                      </td>
                      <td className="py-3.5 pr-5 text-right whitespace-nowrap">
                        <Link
                          href={`/finance/${s.id}`}
                          className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Manage
                        </Link>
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
