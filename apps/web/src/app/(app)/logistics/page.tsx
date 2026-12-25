"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, Ship } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import { fetchShipments } from "@/lib/api/transactions";
import { useAuth } from "@/lib/auth/auth-context";
import type { ShipmentRecord, ShipmentStatus } from "@/lib/types/platform";

const SHIPMENT_BADGE: Record<
  ShipmentStatus,
  { label: string; variant: "neutral" | "info" | "teal" | "warning" | "danger" | "success" }
> = {
  not_shipped: { label: "Not shipped", variant: "neutral" },
  booked: { label: "Booked", variant: "info" },
  in_transit: { label: "In transit", variant: "teal" },
  customs_clearance: { label: "Customs clearance", variant: "warning" },
  delayed: { label: "Delayed", variant: "danger" },
  delivered: { label: "Delivered", variant: "success" },
  unavailable: { label: "Unavailable", variant: "neutral" },
};

export default function LogisticsPage() {
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [shipments, setShipments] = useState<ShipmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session || !activeOrg) return;
    const controller = new AbortController();

    fetchShipments({
      viewerOrganization: activeOrg,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setShipments(res);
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
          err instanceof Error ? err.message : "Unable to load shipments.",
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
          Logistics &amp; Shipments
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Monitor simulated and partner-reported shipment milestones, ETAs, and
          route exceptions.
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
      ) : shipments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Ship className="h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No shipments found
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Shipments are initialized automatically when orders are confirmed.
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
                    <th className="py-3 pr-3 pl-5">Shipment</th>
                    <th className="py-3 pr-4">Order</th>
                    <th className="py-3 pr-4">Route</th>
                    <th className="py-3 pr-4">Carrier / Mode</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Est. arrival</th>
                    <th className="py-3 pr-4">Exception</th>
                    <th className="py-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shipments.map((shp) => {
                    const meta = SHIPMENT_BADGE[shp.status];
                    return (
                      <tr key={shp.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-3 pl-5 font-medium text-[#2563EB] whitespace-nowrap">
                          <Link
                            href={`/logistics/${shp.id}`}
                            className="hover:underline"
                          >
                            {shp.reference}
                          </Link>
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <Link
                            href={`/orders/${shp.orderId}`}
                            className="text-slate-800 hover:underline"
                          >
                            {shp.orderReference}
                          </Link>
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700">
                          {shp.originLocation} → {shp.destinationLocation}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700">
                          {shp.carrierName ?? "Unassigned"} •{" "}
                          {shp.transportMode}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 whitespace-nowrap">
                          {shp.estimatedArrivalIso.slice(0, 10)}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <Badge variant={shp.hasException ? "danger" : "neutral"}>
                            {shp.hasException ? "Delay / Exception" : "None"}
                          </Badge>
                        </td>
                        <td className="py-3.5 pr-5 text-right whitespace-nowrap">
                          <Link
                            href={`/logistics/${shp.id}`}
                            className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Track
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
