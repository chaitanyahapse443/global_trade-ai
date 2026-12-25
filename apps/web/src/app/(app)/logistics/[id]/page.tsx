"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Info,
  MapPin,
  RefreshCw,
  Ship,
} from "lucide-react";
import { AiContextLink } from "@/components/ai/ai-context-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import { fetchShipmentById } from "@/lib/api/transactions";
import { useAuth } from "@/lib/auth/auth-context";
import type { ShipmentRecord } from "@/lib/types/platform";

export default function ShipmentDetailPage() {
  const params = useParams<{ id: string }>();
  const shipmentId = params?.id ?? "";
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [shipment, setShipment] = useState<ShipmentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session || !activeOrg || !shipmentId) return;
    const controller = new AbortController();

    fetchShipmentById({
      id: shipmentId,
      viewerOrganization: activeOrg,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setShipment(res);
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
          err instanceof Error ? err.message : "Unable to load shipment.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => controller.abort();
  }, [session, activeOrg, shipmentId, reloadTick, signOut]);

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-6 w-44 animate-pulse rounded bg-slate-200" />
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (errorMessage || !shipment) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            Shipment unavailable
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {errorMessage ?? "Shipment not found."}
          </p>
          <Link
            href="/logistics"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Logistics
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/logistics"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Logistics
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Shipment {shipment.reference}
            </h1>
            <Badge variant="info">{shipment.status.replace(/_/g, " ")}</Badge>
            <Badge variant="neutral">{shipment.provenance}</Badge>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Order{" "}
            <Link
              href={`/orders/${shipment.orderId}`}
              className="font-medium text-[#2563EB] hover:underline"
            >
              {shipment.orderReference}
            </Link>{" "}
            • Tracking ref: {shipment.trackingReference ?? "Pending assignment"}
          </p>
        </div>

        <Button
          variant="outline"
          disabled={refreshing}
          onClick={() => {
            setRefreshing(true);
            setReloadTick((t) => t + 1);
          }}
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh status
        </Button>
      </div>

      {/* Explicit non-live notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <span>
          No live carrier API connection. Updates reflect deterministic
          simulated or partner-shared events (last updated{" "}
          {shipment.lastUpdatedIso.slice(0, 16).replace("T", " ")}).
          {shipment.isStale && " Data is marked stale."}
        </span>
      </div>

      {/* Lightweight Route Diagram */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Shipment route
          </h2>
          <span className="text-xs text-[#64748B]">
            {shipment.transportMode}
          </span>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <MapPin className="h-4 w-4 text-[#087F83]" />
                Origin
              </div>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {shipment.originLocation}
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {shipment.actualDepartureIso
                  ? `Actual: ${shipment.actualDepartureIso.slice(0, 10)}`
                  : `Est. departure: ${shipment.estimatedDepartureIso.slice(0, 10)}`}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <Ship className="h-4 w-4 text-[#2563EB]" />
                Transshipment
              </div>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {shipment.transshipmentLocation ?? "Direct / Not specified"}
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Carrier: {shipment.carrierName ?? "Pending"}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <MapPin className="h-4 w-4 text-[#142942]" />
                Destination
              </div>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {shipment.destinationLocation}
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {shipment.actualArrivalIso
                  ? `Actual: ${shipment.actualArrivalIso.slice(0, 10)}`
                  : `Est. arrival: ${shipment.estimatedArrivalIso.slice(0, 10)} (Estimate)`}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Events + Exception & AI boundary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Shipment event timeline
            </h2>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="divide-y divide-slate-100">
              {shipment.events.map((ev) => (
                <li key={ev.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">
                      {ev.eventType}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={ev.isActual ? "teal" : "neutral"}>
                        {ev.isActual ? "Actual" : "Estimated / Sim"}
                      </Badge>
                      <Badge variant="info">{ev.source}</Badge>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {ev.location} • {ev.timestampIso.slice(0, 16).replace("T", " ")}
                  </p>
                  <p className="mt-1 text-xs text-slate-700">{ev.detail}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Exceptions &amp; delays
              </h2>
            </CardHeader>
            <CardContent className="pt-4 text-xs">
              {shipment.hasException ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-900">
                  {shipment.exceptionDetail}
                </div>
              ) : (
                <p className="text-[#64748B]">
                  No active shipment delays or route exceptions reported.
                </p>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-[#64748B]">
            <span>Shipment exception intelligence routes to AI Workspace.</span>
            <AiContextLink
              workflow="shipment_assistance"
              label="Investigate shipment exception"
              entityRef={shipment.reference}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
