import {
  AlertCircle,
  FileCheck2,
  FileText,
  ShieldCheck,
  Ship,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { PriorityQueueItem } from "@/lib/types/platform";

const CATEGORY_STYLES: Record<
  PriorityQueueItem["category"],
  { icon: typeof AlertCircle; bg: string; color: string }
> = {
  exception: {
    icon: AlertCircle,
    bg: "bg-rose-50",
    color: "text-rose-600",
  },
  rfq: {
    icon: FileText,
    bg: "bg-blue-50",
    color: "text-[#2563EB]",
  },
  documentation: {
    icon: FileCheck2,
    bg: "bg-sky-50",
    color: "text-sky-700",
  },
  compliance: {
    icon: ShieldCheck,
    bg: "bg-emerald-50",
    color: "text-emerald-700",
  },
  logistics: {
    icon: Ship,
    bg: "bg-[#087F83]/10",
    color: "text-[#087F83]",
  },
};

export function PriorityQueue({ items }: { items: PriorityQueueItem[] }) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Priority work queue
          </h2>
        </div>
        <Badge variant="teal">{items.length} items</Badge>
      </CardHeader>

      <CardContent className="flex-1">
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#64748B]">
            No pending actions in your queue.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => {
              const style = CATEGORY_STYLES[item.category];
              const Icon = style.icon;
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.bg} ${style.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#64748B] truncate">
                        {item.reference} • {item.context}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!item.availableInPhase}
                    title={
                      item.availableInPhase
                        ? item.actionLabel
                        : "Module workflow launches in a later phase"
                    }
                    className="shrink-0"
                  >
                    {item.actionLabel}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
