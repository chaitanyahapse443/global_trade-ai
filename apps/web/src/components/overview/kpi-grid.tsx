import {
  AlertTriangle,
  CircleDollarSign,
  FileText,
  Package,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { OverviewKpi } from "@/lib/types/platform";

const KPI_ICONS: Record<
  OverviewKpi["id"],
  { icon: typeof Package; bg: string; color: string }
> = {
  active_orders: {
    icon: Package,
    bg: "bg-blue-50",
    color: "text-[#2563EB]",
  },
  open_rfqs: {
    icon: FileText,
    bg: "bg-indigo-50",
    color: "text-[#2563EB]",
  },
  trade_value: {
    icon: CircleDollarSign,
    bg: "bg-[#087F83]/10",
    color: "text-[#087F83]",
  },
  shipment_exceptions: {
    icon: AlertTriangle,
    bg: "bg-rose-50",
    color: "text-rose-600",
  },
};

export function KpiGrid({ kpis }: { kpis: OverviewKpi[] }) {
  return (
    <section aria-label="Key trade metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const visual = KPI_ICONS[kpi.id];
          const Icon = visual.icon;
          const DeltaIcon =
            kpi.deltaDirection === "up" ? TrendingUp : TrendingDown;

          return (
            <Card key={kpi.id}>
              <CardContent className="p-4 sm:p-5">
                {/* Top row: icon + provenance badge */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${visual.bg} ${visual.color}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <Badge variant="neutral" className="text-[10px] px-1.5 py-0.5">
                    {kpi.provenance}
                  </Badge>
                </div>

                {/* Metric label + value */}
                <div className="mt-3">
                  <p className="text-sm font-medium text-slate-600 leading-snug">
                    {kpi.label}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 whitespace-nowrap">
                    {kpi.value}
                  </p>
                </div>

                {/* Comparison indicator */}
                <div className="mt-2.5 flex items-center gap-1.5 text-xs">
                  <DeltaIcon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      kpi.deltaTone === "warning"
                        ? "text-[#087F83]"
                        : "text-[#087F83]"
                    }`}
                  />
                  <span className="font-medium text-[#087F83]">
                    {kpi.deltaLabel}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
