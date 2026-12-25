"use client";

import Link from "next/link";
import { Bot } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { AI_WORKFLOW_CATALOG } from "@/lib/fixtures/ai-workspace";
import type { AiWorkflowType } from "@/lib/types/platform";

interface AiContextLinkProps {
  workflow: AiWorkflowType;
  label: string;
  context?: string;
  entityRef?: string;
}

export function AiContextLink({
  workflow,
  label,
  context,
  entityRef,
}: AiContextLinkProps) {
  const { apiMode } = useAuth();
  const def = AI_WORKFLOW_CATALOG.find((w) => w.id === workflow);
  const available =
    apiMode === "mock"
      ? Boolean(def?.supportedInRecordedDemo)
      : Boolean(def?.supportedInApiMode);

  if (!available) {
    return (
      <span
        title="This AI workflow is not yet connected to the backend service."
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 text-xs font-medium text-[#64748B] cursor-not-allowed"
      >
        <Bot className="h-3.5 w-3.5 text-slate-400" />
        {label} (Unavailable)
      </span>
    );
  }

  const params = new URLSearchParams({ workflow });
  if (context) params.set("context", context);
  if (entityRef) params.set("entityRef", entityRef);

  return (
    <Link
      href={`/ai-workspace?${params.toString()}`}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 text-xs font-medium text-[#2563EB] hover:bg-blue-100/70 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
    >
      <Bot className="h-3.5 w-3.5" />
      {label}
    </Link>
  );
}
