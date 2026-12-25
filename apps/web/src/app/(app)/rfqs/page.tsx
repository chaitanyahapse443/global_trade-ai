"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  FileText,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import { fetchRfqs } from "@/lib/api/rfqs";
import { useAuth } from "@/lib/auth/auth-context";
import type { RfqRecord, RfqStatus } from "@/lib/types/platform";

const STATUS_META: Record<
  RfqStatus,
  { label: string; variant: "neutral" | "teal" | "info" | "success" | "danger" }
> = {
  draft: { label: "Draft", variant: "neutral" },
  published: { label: "Published", variant: "teal" },
  evaluating: { label: "Evaluating", variant: "info" },
  closed: { label: "Closed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "danger" },
};

export default function RfqsPage() {
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;
  const canCreateRfq =
    activeOrg?.role === "buyer" || activeOrg?.role === "admin";

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RfqStatus | "">("");
  const [rfqs, setRfqs] = useState<RfqRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session || !activeOrg) return;
    const controller = new AbortController();

    fetchRfqs({
      viewerOrganization: activeOrg,
      filters: { search, status: statusFilter },
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setRfqs(result);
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
          err instanceof ApiClientError
            ? `${err.message} (${err.code})`
            : err instanceof Error
              ? err.message
              : "Unable to load RFQs.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [session, activeOrg, search, statusFilter, reloadTick, signOut]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            RFQs &amp; Quotes
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {activeOrg?.role === "supplier"
              ? "Review published RFQs invited to your organization and submit quotations."
              : "Create requests for quotation, compare landed costs, and manage supplier negotiations."}
          </p>
        </div>

        {canCreateRfq && (
          <Link
            href="/rfqs/new"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white shadow-xs hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Plus className="h-4 w-4" />
            New RFQ
          </Link>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-8">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
              />
              <input
                type="search"
                aria-label="Search RFQs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by RFQ reference, product, buyer, or destination..."
                className="block w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div className="md:col-span-4">
              <select
                aria-label="Filter by RFQ status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as RfqStatus | "")
                }
                className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              >
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="evaluating">Evaluating</option>
                <option value="closed">Closed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* States */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : errorMessage ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <AlertTriangle className="h-8 w-8 text-rose-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Unable to load RFQs
            </h2>
            <p className="mt-1 max-w-md text-sm text-[#64748B]">
              {errorMessage}
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setLoading(true);
                setReloadTick((t) => t + 1);
              }}
              className="mt-4"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : rfqs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <FileText className="h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No RFQs found
            </h2>
            <p className="mt-1 max-w-md text-sm text-[#64748B]">
              {activeOrg?.role === "supplier"
                ? "No published RFQs are currently assigned to your supplier organization."
                : "Create a new RFQ or adjust your search and status filters."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-[#64748B]">
                    <th className="py-3 pr-3 pl-5">Reference</th>
                    <th className="py-3 pr-4">Product / Requirement</th>
                    <th className="py-3 pr-4">Quantity</th>
                    <th className="py-3 pr-4">Buyer</th>
                    <th className="py-3 pr-4">Destination</th>
                    <th className="py-3 pr-4">Deadline</th>
                    <th className="py-3 pr-4">Quotes</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Updated</th>
                    <th className="py-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rfqs.map((rfq) => {
                    const meta = STATUS_META[rfq.status];
                    return (
                      <tr key={rfq.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-3 pl-5 font-medium text-[#2563EB] whitespace-nowrap">
                          <Link
                            href={`/rfqs/${rfq.id}`}
                            className="hover:underline"
                          >
                            {rfq.reference}
                          </Link>
                        </td>
                        <td className="py-3.5 pr-4 font-medium text-slate-900 min-w-[180px]">
                          {rfq.productName}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                          {rfq.quantity.toLocaleString()} {rfq.unit}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                          {rfq.buyerOrgName}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                          {rfq.originCountryCode} → {rfq.destinationNamedPlace}{" "}
                          ({rfq.destinationCountryCode})
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                          {rfq.submissionDeadline}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                          {activeOrg?.role === "supplier"
                            ? "Restricted"
                            : `${rfq.quoteCount} / ${rfq.invitedSuppliers.length}`}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#64748B] whitespace-nowrap">
                          {rfq.updatedAtIso.slice(0, 10)}
                        </td>
                        <td className="py-3.5 pr-5 text-right whitespace-nowrap">
                          <Link
                            href={`/rfqs/${rfq.id}`}
                            className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {activeOrg?.role === "supplier"
                              ? "Respond"
                              : "Manage"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
