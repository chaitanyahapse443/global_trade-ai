import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type {
  DataProvenance,
  OrderStage,
  RecentOrderItem,
} from "@/lib/types/platform";

const STAGE_BADGE_VARIANT: Record<
  OrderStage,
  "info" | "teal" | "warning" | "success"
> = {
  "In production": "info",
  Booked: "teal",
  "In transit": "info",
  "Customs clearance": "warning",
  Delivered: "success",
};

export function RecentOrders({
  orders,
  provenance,
}: {
  orders: RecentOrderItem[];
  provenance: DataProvenance;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold text-slate-900">
            Recent orders
          </h2>
          <Badge variant="neutral">{provenance}</Badge>
        </div>
        <span className="text-xs font-medium text-[#64748B]">
          Orders workspace coming soon
        </span>
      </CardHeader>

      <CardContent>
        {orders.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#64748B]">
            No recent orders found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-[#64748B]">
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="py-2.5 pr-4">Partner</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 text-right">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.orderId} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-medium text-[#2563EB] whitespace-nowrap">
                      {order.orderId}
                    </td>
                    <td className="py-3 pr-4 text-slate-800">{order.partner}</td>
                    <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      {order.amountFormatted}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <Badge variant={STAGE_BADGE_VARIANT[order.stage]}>
                        {order.stage}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
