"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Package, RefreshCw, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import { fetchOrders } from "@/lib/api/transactions";
import { useAuth } from "@/lib/auth/auth-context";
import type { OrderRecord, OrderStatus } from "@/lib/types/platform";

const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; variant: "info" | "teal" | "warning" | "success" | "danger" | "neutral" }
> = {
  confirmed: { label: "Confirmed", variant: "info" },
  in_production: { label: "In production", variant: "teal" },
  ready_for_shipment: { label: "Ready for shipment", variant: "info" },
  shipped: { label: "Shipped", variant: "info" },
  delivered: { label: "Delivered", variant: "success" },
  completed: { label: "Completed", variant: "success" },
  exception: { label: "Exception", variant: "danger" },
  disputed: { label: "Disputed", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "neutral" },
};

export default function OrdersPage() {
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "">("");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session || !activeOrg) return;
    const controller = new AbortController();

    fetchOrders({
      viewerOrganization: activeOrg,
      search,
      status: statusFilter,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setOrders(res);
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
              : "Unable to load orders.",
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Orders
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Track confirmed trade orders, production milestones, compliance
          readiness, and settlement progress.
        </p>
      </div>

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
                aria-label="Search orders"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by order reference, product, partner, or destination..."
                className="block w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div className="md:col-span-4">
              <select
                aria-label="Filter by order status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as OrderStatus | "")
                }
                className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              >
                <option value="">All statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="in_production">In production</option>
                <option value="ready_for_shipment">Ready for shipment</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="completed">Completed</option>
                <option value="exception">Exception</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : errorMessage ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <AlertTriangle className="h-8 w-8 text-rose-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Unable to load orders
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">{errorMessage}</p>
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
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Package className="h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No orders found
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Orders are created when an authorized buyer accepts a supplier
              quotation.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-[#64748B]">
                    <th className="py-3 pr-3 pl-5">Order</th>
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Trading partner</th>
                    <th className="py-3 pr-4">Quantity</th>
                    <th className="py-3 pr-4">Agreed value</th>
                    <th className="py-3 pr-4">Destination</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord) => {
                    const meta = ORDER_STATUS_META[ord.status];
                    const partnerName =
                      activeOrg?.role === "supplier"
                        ? ord.buyerOrgName
                        : ord.supplierOrgName;

                    return (
                      <tr key={ord.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-3 pl-5 font-medium text-[#2563EB] whitespace-nowrap">
                          <Link
                            href={`/orders/${ord.id}`}
                            className="hover:underline"
                          >
                            {ord.reference}
                          </Link>
                        </td>
                        <td className="py-3.5 pr-4 font-medium text-slate-900">
                          {ord.productName}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                          {partnerName}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                          {ord.quantity.toLocaleString()} {ord.unit}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                          {ord.currency}{" "}
                          {Number(ord.agreedTotalAmount).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2 },
                          )}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                          {ord.namedPlace} ({ord.destinationCountryCode})
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td className="py-3.5 pr-5 text-right whitespace-nowrap">
                          <Link
                            href={`/orders/${ord.id}`}
                            className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            View order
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
