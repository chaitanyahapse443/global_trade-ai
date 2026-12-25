"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Calendar, RefreshCw } from "lucide-react";
import { AiInsightCard } from "@/components/overview/ai-insight-card";
import { KpiGrid } from "@/components/overview/kpi-grid";
import { PriorityQueue } from "@/components/overview/priority-queue";
import { RecentOrders } from "@/components/overview/recent-orders";
import { TradeValueChart } from "@/components/overview/trade-value-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPlatformCapabilities } from "@/lib/api/capabilities";
import { ApiClientError } from "@/lib/api/client";
import { fetchOverviewDashboard } from "@/lib/api/overview";
import { useAuth } from "@/lib/auth/auth-context";
import type { OverviewDashboardData } from "@/lib/types/platform";

export default function OverviewPage() {
  const { session } = useAuth();
  const capabilities = getPlatformCapabilities();
  const [data, setData] = useState<OverviewDashboardData | null>(null);
  const [loading, setLoading] = useState(capabilities.overviewLive);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setErrorMessage(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!session || !capabilities.overviewLive) return;
    const controller = new AbortController();

    fetchOverviewDashboard({
      organizationId: session.activeOrganization.id,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
          setErrorMessage(null);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof ApiClientError
            ? `${err.message} (${err.code})`
            : err instanceof Error
              ? err.message
              : "Unable to load overview data.";
        setErrorMessage(message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [session, capabilities.overviewLive, reloadTick]);

  if (!capabilities.overviewLive) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Business overview
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B]">
            Active workspace for {session?.activeOrganization.name}
          </p>
        </div>

        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Overview aggregation endpoint unavailable
            </h2>
            <p className="text-sm text-[#64748B]">
              In live API mode, overview KPIs and trade-value trends require
              the Trade Operations and Market Intelligence backend modules.
              Connected platform modules are available below:
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/discover"
                className="inline-flex h-9 items-center rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-blue-700"
              >
                Open Product Catalog
              </Link>
              <Link
                href="/organization"
                className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Manage Organization
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading overview">
        <div className="flex items-center justify-between">
          <div className="h-8 w-52 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-9 w-32 animate-pulse rounded-lg bg-slate-200" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            Unable to load business overview
          </h1>
          <p className="mt-1 max-w-md text-sm text-[#64748B]">{errorMessage}</p>
          <Button onClick={handleRetry} variant="outline" className="mt-4">
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Business overview
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B]">
            Active workspace for {session?.activeOrganization.name}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-2xs">
          <Calendar className="h-4 w-4 text-[#64748B]" />
          <span>{data.periodLabel}</span>
        </div>
      </div>

      {/* KPI cards */}
      <KpiGrid kpis={data.kpis} />

      {/* Middle row: Trend chart + Priority work queue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TradeValueChart
            series={data.trendSeries}
            provenance={data.provenance}
          />
        </div>
        <div className="lg:col-span-5">
          <PriorityQueue items={data.priorityQueue} />
        </div>
      </div>

      {/* Bottom row: Recent orders + Contextual AI insight */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <RecentOrders
            orders={data.recentOrders}
            provenance={data.provenance}
          />
        </div>
        <div className="lg:col-span-4">
          <AiInsightCard insight={data.aiInsight} />
        </div>
      </div>
    </div>
  );
}
