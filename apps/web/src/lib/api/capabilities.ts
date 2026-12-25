import { getApiMode } from "@/lib/api/client";

/**
 * Explicit backend capability matrix for Phase 07A.
 * In `api` mode, only Member 1's implemented core platform services are enabled;
 * Member 2 (AI/Intelligence) and Member 3 (Trade Operations) remain unavailable
 * until their backend endpoints are deployed.
 */
export function getPlatformCapabilities() {
  const isMock = getApiMode() === "mock";
  return {
    isMock,
    auth: true,
    organizations: true,
    catalog: true,
    adminVerifications: true,
    overviewLive: isMock,
    discoveryPartners: isMock,
    marketIntelligence: isMock,
    rfqsAndQuotes: isMock,
    orders: isMock,
    compliance: isMock,
    logistics: isMock,
    finance: isMock,
    aiWorkspace: isMock,
  };
}
