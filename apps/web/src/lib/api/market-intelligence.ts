import { apiRequest, getApiMode } from "@/lib/api/client";
import { buildMockMarketReport } from "@/lib/fixtures/market-intelligence";
import type {
  MarketIntelligenceReport,
  MarketResearchQuery,
} from "@/lib/types/platform";

export async function runMarketResearch(options: {
  query: MarketResearchQuery;
  token?: string;
  signal?: AbortSignal;
}): Promise<MarketIntelligenceReport> {
  if (getApiMode() === "mock") {
    return structuredClone(buildMockMarketReport(options.query));
  }

  return apiRequest<MarketIntelligenceReport>("/market/research", {
    method: "POST",
    body: options.query,
    token: options.token,
    signal: options.signal,
  });
}
