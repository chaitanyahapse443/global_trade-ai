"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  FileCheck2,
  Landmark,
  Ship,
} from "lucide-react";
import { AiContextLink } from "@/components/ai/ai-context-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import {
  advanceOrderStatus,
  fetchOrderById,
  fetchOrderCompliances,
  fetchSettlementById,
  fetchShipmentById,
} from "@/lib/api/transactions";
import { useAuth } from "@/lib/auth/auth-context";
import { formatMinorUnits } from "@/lib/fixtures/transactions";
import type {
  OrderComplianceRecord,
  OrderRecord,
  OrderStatus,
  SandboxSettlementRecord,
  ShipmentRecord,
} from "@/lib/types/platform";

const NEXT_TRANSITION: Partial<
  Record<OrderStatus, { next: OrderStatus; label: string }>
> = {
  confirmed: { next: "in_production", label: "Mark In Production" },
  in_production: {
    next: "ready_for_shipment",
    label: "Mark Ready for Shipment",
  },
  ready_for_shipment: { next: "shipped", label: "Mark Shipped (Simulated)" },
  shipped: { next: "delivered", label: "Mark Delivered (Simulated)" },
  delivered: { next: "completed", label: "Complete Order" },
};

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id ?? "";
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [compliance, setCompliance] = useState<OrderComplianceRecord | null>(
    null,
  );
  const [shipment, setShipment] = useState<ShipmentRecord | null>(null);
  const [settlement, setSettlement] = useState<SandboxSettlementRecord | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session || !activeOrg || !orderId) return;
    const controller = new AbortController();

    async function loadOrderBundle() {
      if (!session || !activeOrg) return;
      const ord = await fetchOrderById({
        id: orderId,
        viewerOrganization: activeOrg,
        token: session.accessToken,
        signal: controller.signal,
      });
      const [comps, shp, set] = await Promise.all([
        fetchOrderCompliances({
          viewerOrganization: activeOrg,
          token: session.accessToken,
          signal: controller.signal,
        }),
        fetchShipmentById({
          id: ord.shipmentId,
          viewerOrganization: activeOrg,
          token: session.accessToken,
          signal: controller.signal,
        }).catch(() => null),
        fetchSettlementById({
          id: ord.settlementId,
          viewerOrganization: activeOrg,
          token: session.accessToken,
          signal: controller.signal,
        }).catch(() => null),
      ]);
      return {
        ord,
        comp: comps.find((c) => c.orderId === ord.id) ?? null,
        shp,
        set,
      };
    }

    loadOrderBundle()
      .then((res) => {
        if (!res || controller.signal.aborted) return;
        setOrder(res.ord);
        setCompliance(res.comp);
        setShipment(res.shp);
        setSettlement(res.set);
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
              : "Unable to load order details.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [session, activeOrg, orderId, reloadTick, signOut]);

  async function handleAdvance(nextStatus: OrderStatus) {
    if (!session || !activeOrg || !order) return;
    setUpdating(true);
    try {
      await advanceOrderStatus({
        orderId: order.id,
        nextStatus,
        actorOrg: activeOrg,
        token: session.accessToken,
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to update order status.",
      );
    } finally {
      setUpdating(false);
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

  if (errorMessage || !order) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            Order unavailable
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {errorMessage ?? "Order not found."}
          </p>
          <Link
            href="/orders"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Orders
          </Link>
        </CardContent>
      </Card>
    );
  }

  const transition = NEXT_TRANSITION[order.status];
  const isSupplierStep =
    transition &&
    (transition.next === "in_production" ||
      transition.next === "ready_for_shipment" ||
      transition.next === "shipped");
  const canExecuteTransition =
    transition &&
    (activeOrg?.role === "admin" ||
      (isSupplierStep
        ? activeOrg?.role === "supplier"
        : activeOrg?.role === "buyer"));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Order {order.reference}
            </h1>
            <Badge variant="teal">{order.status.replace(/_/g, " ")}</Badge>
            <Badge variant="neutral">{order.provenance}</Badge>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Source: {order.sourceRfqReference} • Accepted Quote Rev #
            {order.acceptedRevision} (Snapshot locked)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AiContextLink
            workflow="trade_risk"
            label="Review trade risks"
            entityRef={order.reference}
          />
          {canExecuteTransition && transition && (
            <Button
              onClick={() => void handleAdvance(transition.next)}
              disabled={updating}
            >
              {updating ? "Updating..." : transition.label}
              <ArrowRight className="h-4 w-4" />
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

      {/* Order Summary */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Order summary &amp; commercial terms
          </h2>
        </CardHeader>
        <CardContent className="pt-4">
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-[#64748B]">
                Buyer (Importer)
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {order.buyerOrgName} ({order.buyerCountryCode})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">
                Supplier (Exporter)
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {order.supplierOrgName} ({order.supplierCountryCode})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">
                Product &amp; quantity
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {order.productName} • {order.quantity.toLocaleString()}{" "}
                {order.unit}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">
                Agreed quote value
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {formatMinorUnits(order.agreedAmountMinorUnits, order.currency)}{" "}
                <span className="text-xs font-normal text-[#64748B]">
                  ({order.currency} {order.agreedUnitPrice} / {order.unit})
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">
                Delivery terms &amp; deadline
              </dt>
              <dd className="mt-0.5 text-slate-900">
                {order.incoterm} {order.namedPlace} • Due{" "}
                {order.deliveryDeadline}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">
                Payment terms
              </dt>
              <dd className="mt-0.5 text-slate-900">{order.paymentTerms}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Lifecycle Timeline */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Order lifecycle
          </h2>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {order.timeline.map((step) => (
              <div
                key={step.id}
                className={`rounded-lg border p-3 text-xs ${
                  step.completed
                    ? "border-[#087F83]/30 bg-[#087F83]/5"
                    : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  {step.completed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#087F83]" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span>{step.label}</span>
                </div>
                <p className="mt-1.5 text-[#64748B]">{step.detail}</p>
                {step.timestampIso && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    {step.timestampIso.slice(0, 10)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Linked Workspaces: Compliance/Docs, Logistics, Sandbox Settlement */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#142942]" />
              <h2 className="text-sm font-semibold text-slate-900">
                Compliance &amp; documents
              </h2>
            </div>
            <Link
              href="/compliance"
              className="text-xs font-medium text-[#2563EB] hover:underline"
            >
              Open →
            </Link>
          </CardHeader>
          <CardContent className="pt-4 space-y-2 text-xs">
            <p className="text-slate-700">
              Status:{" "}
              <strong className="text-slate-900">
                {compliance?.overallStatus ?? "unavailable"}
              </strong>
            </p>
            <p className="text-[#64748B]">
              Documents accepted:{" "}
              {compliance
                ? `${compliance.documents.filter((d) => d.reviewStatus === "accepted").length} / ${compliance.documents.length}`
                : "N/A"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Ship className="h-4 w-4 text-[#142942]" />
              <h2 className="text-sm font-semibold text-slate-900">
                Shipment summary
              </h2>
            </div>
            <Link
              href={shipment ? `/logistics/${shipment.id}` : "/logistics"}
              className="text-xs font-medium text-[#2563EB] hover:underline"
            >
              Track →
            </Link>
          </CardHeader>
          <CardContent className="pt-4 space-y-2 text-xs">
            <p className="text-slate-700">
              Status:{" "}
              <strong className="text-slate-900">
                {shipment?.status.replace(/_/g, " ") ?? "unavailable"}
              </strong>
            </p>
            <p className="text-[#64748B]">
              {shipment
                ? `${shipment.originLocation} → ${shipment.destinationLocation}`
                : "No shipment linked"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[#142942]" />
              <h2 className="text-sm font-semibold text-slate-900">
                Sandbox settlement
              </h2>
            </div>
            <Link
              href={settlement ? `/finance/${settlement.id}` : "/finance"}
              className="text-xs font-medium text-[#2563EB] hover:underline"
            >
              Manage →
            </Link>
          </CardHeader>
          <CardContent className="pt-4 space-y-2 text-xs">
            <p className="text-slate-700">
              Released (sim):{" "}
              <strong className="text-slate-900">
                {settlement
                  ? formatMinorUnits(
                      settlement.simulatedReleasedMinorUnits,
                      settlement.currency,
                    )
                  : "N/A"}
              </strong>
            </p>
            <p className="text-[#64748B]">
              Funded (sim):{" "}
              {settlement
                ? formatMinorUnits(
                    settlement.simulatedFundedMinorUnits,
                    settlement.currency,
                  )
                : "N/A"}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
