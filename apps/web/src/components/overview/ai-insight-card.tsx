import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { ContextualAiInsight } from "@/lib/types/platform";

export function AiInsightCard({ insight }: { insight: ContextualAiInsight }) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#087F83]" />
          <h2 className="text-base font-semibold text-slate-900">AI insight</h2>
          <Badge variant="neutral">{insight.provenance}</Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between">
        <div className="rounded-lg border border-blue-100 bg-slate-50/80 p-4">
          <h3 className="text-sm font-semibold text-slate-900">
            {insight.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {insight.summary}
          </p>
          <p className="mt-3 text-xs font-medium text-[#64748B]">
            {insight.actionLabel}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
