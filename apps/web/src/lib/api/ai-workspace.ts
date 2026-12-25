import { apiRequest, getApiMode } from "@/lib/api/client";
import {
  AI_WORKFLOW_CATALOG,
  INITIAL_AGENT_RUNS,
} from "@/lib/fixtures/ai-workspace";
import type {
  AgentApprovalDecision,
  AgentApprovalRequest,
  AgentRunRecord,
  OrganizationSummary,
  StartAgentRunInput,
} from "@/lib/types/platform";

const AI_STORE_KEY = "tradesphere_phase6_ai_store";
let inMemoryRuns: AgentRunRecord[] | null = null;

function readAiStore(): AgentRunRecord[] {
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(AI_STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AgentRunRecord[];
        inMemoryRuns = parsed;
        return parsed;
      }
    } catch {
      // Fallback to in-memory store.
    }
  }
  if (!inMemoryRuns) {
    inMemoryRuns = structuredClone(INITIAL_AGENT_RUNS);
  }
  return inMemoryRuns;
}

function writeAiStore(runs: AgentRunRecord[]): void {
  inMemoryRuns = runs;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(AI_STORE_KEY, JSON.stringify(runs));
    } catch {
      // Ignore storage quota issues.
    }
  }
}

function canAccessRun(run: AgentRunRecord, org: OrganizationSummary): boolean {
  if (org.role === "admin") return true;
  return run.organizationId === org.id;
}

export async function fetchAgentRuns(options: {
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<AgentRunRecord[]> {
  if (getApiMode() === "mock") {
    const runs = readAiStore();
    return structuredClone(
      runs
        .filter((r) => canAccessRun(r, options.viewerOrganization))
        .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso)),
    );
  }

  return apiRequest<AgentRunRecord[]>("/agents/runs", {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}

export async function fetchAgentRunById(options: {
  runId: string;
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<AgentRunRecord> {
  if (getApiMode() === "mock") {
    const runs = readAiStore();
    const run = runs.find((r) => r.id === options.runId);
    if (!run) throw new Error("Agent run not found.");
    if (!canAccessRun(run, options.viewerOrganization)) {
      throw new Error(
        "Unauthorized: This agent run belongs to another organization.",
      );
    }
    return structuredClone(run);
  }

  return apiRequest<AgentRunRecord>(
    `/agents/runs/${encodeURIComponent(options.runId)}`,
    {
      method: "GET",
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function startAgentRun(options: {
  input: StartAgentRunInput;
  actorName: string;
  actorOrg: OrganizationSummary;
  token?: string;
}): Promise<AgentRunRecord> {
  if (getApiMode() === "mock") {
    const wf = AI_WORKFLOW_CATALOG.find((w) => w.id === options.input.workflowType);
    if (!wf || !wf.supportedInRecordedDemo) {
      throw new Error(
        "This workflow is not yet connected in the recorded demo environment.",
      );
    }
    const runs = readAiStore();
    const nowIso = new Date().toISOString();
    const seq = runs.length + 1;
    const runId = `agt-demo-${Date.now()}`;
    const ref = `AGT-DEMO-${String(seq).padStart(3, "0")}`;

    const needsApproval =
      options.input.workflowType === "trade_risk" ||
      options.input.workflowType === "negotiation_assistance";

    const created: AgentRunRecord = {
      id: runId,
      reference: ref,
      workflowType: options.input.workflowType,
      organizationId: options.actorOrg.id,
      organizationName: options.actorOrg.name,
      contextLabel: options.input.contextLabel,
      targetEntityId: options.input.targetEntityId,
      targetEntityRef: options.input.targetEntityRef,
      initiatedBy: options.actorName,
      status: needsApproval ? "awaiting_approval" : "completed",
      steps: [
        {
          id: "st-1",
          label: "Business context loaded",
          detail: `Loaded ${options.input.contextLabel} for ${options.actorOrg.name}.`,
          status: "completed",
          timestampIso: nowIso,
        },
        {
          id: "st-2",
          label: "Recorded demo fixture evaluated",
          detail: `Applied recorded-demo workflow template (${wf.label}).`,
          status: "completed",
          timestampIso: nowIso,
        },
        ...(needsApproval
          ? [
              {
                id: "st-3",
                label: "Human review requested",
                detail: "Awaiting authorized human review decision.",
                status: "waiting" as const,
                timestampIso: nowIso,
              },
            ]
          : []),
      ],
      resultSummary: `Recorded demo output for ${wf.label} (${options.input.contextLabel}). No live LLM was invoked.`,
      findings: [
        {
          title: "Recorded demo result",
          severity: "info",
          detail:
            "This output is a deterministic recorded-demo fixture illustrating the structured response format.",
        },
      ],
      evidenceReferences: [
        {
          sourceId: `demo-${runId}`,
          sourceName: "TradeSphere Recorded Demo Fixture",
          retrievedAtIso: nowIso,
          mode: "RECORDED DEMO",
        },
      ],
      missingInformation: ["Live intelligence service connection not active"],
      warningsAndLimitations: [
        "Recorded demo — does not invoke Gemini, Grok, Ollama, or live tools.",
      ],
      suggestedNextSteps: [
        needsApproval
          ? "Review and decide on the pending draft recommendation below."
          : "Inspect the source evidence and proceed to the corresponding workspace.",
      ],
      approvalRequest: needsApproval
        ? {
            id: `apr-${Date.now()}`,
            runId,
            workflowType: options.input.workflowType,
            organizationId: options.actorOrg.id,
            proposedAction: `Review draft for ${wf.label}`,
            targetEntityType: options.input.targetEntityRef ? "Entity" : "Workflow",
            targetEntityRef: options.input.targetEntityRef ?? ref,
            resourceVersion: "v1",
            expectedConsequences:
              "Records human review decision on the draft recommendation only.",
            evidenceSummary: [options.input.contextLabel],
            missingInformation: ["Live intelligence service verification"],
            draftNote: `Recorded draft recommendation for ${options.input.contextLabel}. Verify supporting records before acting.`,
            reviewerNotes: null,
            approverName: null,
            decision: "pending",
            decidedAtIso: null,
            expiresAtIso: "2027-01-31T23:59:59Z",
          }
        : undefined,
      provenance: "RECORDED DEMO",
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    runs.unshift(created);
    writeAiStore(runs);
    return structuredClone(created);
  }

  return apiRequest<AgentRunRecord>("/agents/runs", {
    method: "POST",
    body: options.input,
    token: options.token,
  });
}

export async function cancelAgentRun(options: {
  runId: string;
  actorOrg: OrganizationSummary;
  token?: string;
}): Promise<AgentRunRecord> {
  if (getApiMode() === "mock") {
    const runs = readAiStore();
    const run = runs.find((r) => r.id === options.runId);
    if (!run) throw new Error("Agent run not found.");
    if (!canAccessRun(run, options.actorOrg)) {
      throw new Error("Unauthorized to cancel this run.");
    }
    if (
      run.status === "completed" ||
      run.status === "failed" ||
      run.status === "cancelled"
    ) {
      throw new Error(`Cannot cancel run in terminal status '${run.status}'.`);
    }
    const nowIso = new Date().toISOString();
    run.status = "cancelled";
    run.updatedAtIso = nowIso;
    if (run.approvalRequest && run.approvalRequest.decision === "pending") {
      run.approvalRequest.decision = "rejected";
      run.approvalRequest.reviewerNotes = "Run cancelled by user.";
      run.approvalRequest.decidedAtIso = nowIso;
    }
    writeAiStore(runs);
    return structuredClone(run);
  }

  return apiRequest<AgentRunRecord>(
    `/agents/runs/${encodeURIComponent(options.runId)}/cancel`,
    {
      method: "POST",
      token: options.token,
    },
  );
}

export async function fetchAgentApprovals(options: {
  viewerOrganization: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<AgentApprovalRequest[]> {
  if (getApiMode() === "mock") {
    const runs = readAiStore();
    return structuredClone(
      runs
        .filter(
          (r) =>
            canAccessRun(r, options.viewerOrganization) &&
            r.approvalRequest !== undefined,
        )
        .map((r) => r.approvalRequest as AgentApprovalRequest),
    );
  }

  return apiRequest<AgentApprovalRequest[]>("/agents/approvals", {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}

export async function submitApprovalDecision(options: {
  approvalId: string;
  decision: Exclude<AgentApprovalDecision, "pending">;
  draftNote?: string;
  reviewerNotes: string;
  actorName: string;
  actorOrg: OrganizationSummary;
  token?: string;
}): Promise<AgentRunRecord> {
  if (getApiMode() === "mock") {
    if (options.actorOrg.role === "supplier" && options.decision === "approved") {
      // Suppliers can only approve their own org's runs; if not matching org, deny.
      const runs = readAiStore();
      const target = runs.find((r) => r.approvalRequest?.id === options.approvalId);
      if (target && target.organizationId !== options.actorOrg.id) {
        throw new Error("Unauthorized to decide on another organization's approval.");
      }
    }

    const runs = readAiStore();
    const run = runs.find((r) => r.approvalRequest?.id === options.approvalId);
    if (!run || !run.approvalRequest) {
      throw new Error("Approval request not found.");
    }
    if (!canAccessRun(run, options.actorOrg)) {
      throw new Error("Unauthorized to decide on this approval request.");
    }
    if (run.approvalRequest.decision !== "pending") {
      throw new Error(
        `Duplicate decision rejected: approval already marked '${run.approvalRequest.decision}'.`,
      );
    }
    const nowIso = new Date().toISOString();
    if (run.approvalRequest.expiresAtIso < nowIso) {
      throw new Error("Approval request has expired (stale approval).");
    }

    run.approvalRequest.decision = options.decision;
    if (options.draftNote !== undefined) {
      run.approvalRequest.draftNote = options.draftNote;
    }
    run.approvalRequest.reviewerNotes = options.reviewerNotes || null;
    run.approvalRequest.approverName = options.actorName;
    run.approvalRequest.decidedAtIso = nowIso;

    run.status =
      options.decision === "approved"
        ? "completed"
        : options.decision === "rejected"
          ? "cancelled"
          : "awaiting_approval";
    run.updatedAtIso = nowIso;

    const waitingStep = run.steps.find((s) => s.status === "waiting");
    if (waitingStep) {
      waitingStep.status = "completed";
      waitingStep.timestampIso = nowIso;
      waitingStep.detail = `Human decision: ${options.decision} by ${options.actorName}.`;
    }

    writeAiStore(runs);
    return structuredClone(run);
  }

  return apiRequest<AgentRunRecord>(
    `/agents/approvals/${encodeURIComponent(options.approvalId)}/decision`,
    {
      method: "POST",
      body: {
        decision: options.decision,
        draft_note: options.draftNote,
        reviewer_notes: options.reviewerNotes,
      },
      token: options.token,
    },
  );
}
