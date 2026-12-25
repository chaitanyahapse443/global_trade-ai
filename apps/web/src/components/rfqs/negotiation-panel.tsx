"use client";

import { useState, type FormEvent } from "react";
import { Bot, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type {
  CreateNegotiationMessageInput,
  NegotiationMessage,
  QuotationRecord,
  RfqRecord,
} from "@/lib/types/platform";

interface NegotiationPanelProps {
  rfq: RfqRecord;
  quotation: QuotationRecord;
  messages: NegotiationMessage[];
  initialDraftBody?: string;
  onSendMessage: (input: CreateNegotiationMessageInput) => Promise<void>;
}

export function NegotiationPanel({
  rfq,
  quotation,
  messages,
  initialDraftBody,
  onSendMessage,
}: NegotiationPanelProps) {
  const isClosed = rfq.status === "closed" || rfq.status === "cancelled";

  const [messageType, setMessageType] = useState<"message" | "counteroffer">(
    "counteroffer",
  );
  const [proposedUnitPrice, setProposedUnitPrice] = useState(
    quotation.unitPrice,
  );
  const [proposedLeadDays, setProposedLeadDays] = useState(
    String(quotation.estimatedDeliveryDays),
  );
  const [proposedIncoterm, setProposedIncoterm] = useState(quotation.incoterm);
  const [body, setBody] = useState(initialDraftBody ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!body.trim()) {
      setErrorMessage("Enter a message or counteroffer rationale.");
      return;
    }

    if (
      messageType === "counteroffer" &&
      !/^\d+(\.\d{1,6})?$/.test(proposedUnitPrice.trim())
    ) {
      setErrorMessage("Proposed unit price must be a valid decimal number.");
      return;
    }

    setSubmitting(true);
    try {
      await onSendMessage({
        quotationId: quotation.id,
        messageType,
        body: body.trim(),
        proposedUnitPrice:
          messageType === "counteroffer" ? proposedUnitPrice.trim() : undefined,
        proposedLeadDays:
          messageType === "counteroffer"
            ? Math.max(1, Number(proposedLeadDays) || quotation.estimatedDeliveryDays)
            : undefined,
        proposedIncoterm:
          messageType === "counteroffer" ? proposedIncoterm : undefined,
      });
      setBody("");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to send message.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Negotiation thread — {quotation.supplierName}
          </h2>
          <Badge variant="info">Rev #{quotation.revision}</Badge>
          <Badge variant="neutral">Non-binding</Badge>
        </div>
        <span className="text-xs text-[#64748B]">
          Current offer: {quotation.currency} {quotation.unitPrice} /{" "}
          {quotation.unit} ({quotation.incoterm} {quotation.namedPlace})
        </span>
      </CardHeader>

      <CardContent className="pt-4 space-y-5">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Thread */}
          <div className="space-y-3 lg:col-span-7">
            {messages.length === 0 ? (
              <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-[#64748B]">
                No negotiation messages recorded yet for this quotation.
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg border p-3 text-xs ${
                      msg.senderRole === "buyer"
                        ? "border-blue-100 bg-blue-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {msg.senderOrgName} ({msg.senderRole})
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {msg.createdAtIso.slice(0, 16).replace("T", " ")}
                      </span>
                    </div>
                    {msg.messageType === "counteroffer" && (
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        <Badge variant="warning">Counteroffer</Badge>
                        {msg.proposedUnitPrice && (
                          <span className="font-medium text-slate-800">
                            Target: {quotation.currency} {msg.proposedUnitPrice}
                          </span>
                        )}
                        {msg.proposedLeadDays && (
                          <span className="text-[#64748B]">
                            • {msg.proposedLeadDays} days
                          </span>
                        )}
                        {msg.proposedIncoterm && (
                          <span className="text-[#64748B]">
                            • {msg.proposedIncoterm}
                          </span>
                        )}
                      </div>
                    )}
                    <p className="mt-1.5 text-slate-700 leading-relaxed">
                      {msg.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Reserved AI Negotiation Agent slot */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#64748B]">
              <span className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-slate-400" />
                AI Negotiation Agent assistance is unavailable until agent
                orchestration connects.
              </span>
              <Button size="sm" variant="outline" disabled>
                AI Draft (Unavailable)
              </Button>
            </div>
          </div>

          {/* Manual counteroffer / message form */}
          <div className="lg:col-span-5">
            {isClosed ? (
              <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-[#64748B]">
                Negotiation is closed for this RFQ.
              </p>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">
                    Send message / counteroffer
                  </span>
                  <select
                    aria-label="Message type"
                    value={messageType}
                    onChange={(e) =>
                      setMessageType(
                        e.target.value as "message" | "counteroffer",
                      )
                    }
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900"
                  >
                    <option value="counteroffer">Counteroffer</option>
                    <option value="message">Message</option>
                  </select>
                </div>

                {messageType === "counteroffer" && (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label
                        htmlFor="neg-price"
                        className="block text-[11px] font-medium text-slate-700"
                      >
                        Price ({quotation.currency})
                      </label>
                      <input
                        id="neg-price"
                        type="text"
                        inputMode="decimal"
                        value={proposedUnitPrice}
                        onChange={(e) => setProposedUnitPrice(e.target.value)}
                        className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="neg-lead"
                        className="block text-[11px] font-medium text-slate-700"
                      >
                        Lead days
                      </label>
                      <input
                        id="neg-lead"
                        type="number"
                        min={1}
                        value={proposedLeadDays}
                        onChange={(e) => setProposedLeadDays(e.target.value)}
                        className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="neg-inc"
                        className="block text-[11px] font-medium text-slate-700"
                      >
                        Incoterm
                      </label>
                      <input
                        id="neg-inc"
                        type="text"
                        value={proposedIncoterm}
                        onChange={(e) => setProposedIncoterm(e.target.value)}
                        className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="neg-body"
                    className="block text-[11px] font-medium text-slate-700"
                  >
                    Message *
                  </label>
                  <textarea
                    id="neg-body"
                    rows={3}
                    required
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Propose target terms or clarify commercial conditions..."
                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                {errorMessage && (
                  <p role="alert" className="text-xs text-rose-700">
                    {errorMessage}
                  </p>
                )}

                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting}
                  className="w-full"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting
                    ? "Sending..."
                    : messageType === "counteroffer"
                      ? "Send non-binding counteroffer"
                      : "Send message"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
