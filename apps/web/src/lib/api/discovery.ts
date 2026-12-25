import { apiRequest, getApiMode } from "@/lib/api/client";
import { CATALOG_PRODUCTS_FIXTURE } from "@/lib/fixtures/catalog";
import {
  BUYER_FIXTURES,
  COMPANY_DETAIL_OVERRIDES,
  SUPPLIER_FIXTURES,
} from "@/lib/fixtures/discovery";
import type {
  CompanyDetailProfile,
  DiscoveryPartnerSummary,
  PartnerType,
} from "@/lib/types/platform";

export type PartnerSortOption = "rank" | "name" | "country";

export interface PartnerFilterParams {
  search?: string;
  category?: string;
  countryCode?: string;
  sortBy?: PartnerSortOption;
}

function filterAndSortPartners(
  list: DiscoveryPartnerSummary[],
  filters?: PartnerFilterParams,
): DiscoveryPartnerSummary[] {
  const query = filters?.search?.trim().toLowerCase() ?? "";
  const category = filters?.category?.trim() ?? "";
  const country = filters?.countryCode?.trim() ?? "";
  const sortBy = filters?.sortBy ?? "rank";

  const filtered = list.filter((item) => {
    if (category && !item.categories.includes(category)) return false;
    if (country && item.countryCode !== country) return false;
    if (query) {
      const haystack = [
        item.companyName,
        item.countryName,
        item.location,
        item.businessType,
        item.categories.join(" "),
        item.capabilities?.join(" ") ?? "",
        item.purchasingInterests?.join(" ") ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === "name") return a.companyName.localeCompare(b.companyName);
    if (sortBy === "country") return a.countryName.localeCompare(b.countryName);
    const rankA = a.recommendation?.rank ?? Number.MAX_SAFE_INTEGER;
    const rankB = b.recommendation?.rank ?? Number.MAX_SAFE_INTEGER;
    return rankA - rankB;
  });
}

export async function fetchDiscoveryPartners(options: {
  partnerType: PartnerType;
  filters?: PartnerFilterParams;
  token?: string;
  signal?: AbortSignal;
}): Promise<DiscoveryPartnerSummary[]> {
  const { partnerType, filters } = options;

  if (getApiMode() === "mock") {
    const source =
      partnerType === "supplier" ? SUPPLIER_FIXTURES : BUYER_FIXTURES;
    return structuredClone(filterAndSortPartners(source, filters));
  }

  const params = new URLSearchParams();
  if (filters?.search?.trim()) params.set("q", filters.search.trim());
  if (filters?.category) params.set("category", filters.category);
  if (filters?.countryCode) params.set("country", filters.countryCode);
  if (filters?.sortBy) params.set("sort", filters.sortBy);

  const queryStr = params.toString();
  const endpoint =
    partnerType === "supplier" ? "/partners/suppliers" : "/partners/buyers";

  return apiRequest<DiscoveryPartnerSummary[]>(
    queryStr ? `${endpoint}?${queryStr}` : endpoint,
    {
      method: "GET",
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function fetchCompanyDetail(options: {
  id: string;
  token?: string;
  signal?: AbortSignal;
}): Promise<CompanyDetailProfile> {
  if (getApiMode() === "mock") {
    const allPartners = [...SUPPLIER_FIXTURES, ...BUYER_FIXTURES];
    const match = allPartners.find((p) => p.id === options.id);
    if (!match) {
      throw new Error("Company profile not found in mock discovery fixtures.");
    }

    const override = COMPANY_DETAIL_OVERRIDES[match.id];
    const products = CATALOG_PRODUCTS_FIXTURE.filter(
      (prod) => prod.supplierId === match.id,
    );

    const profile: CompanyDetailProfile = {
      id: match.id,
      partnerType: match.partnerType,
      companyName: match.companyName,
      countryCode: match.countryCode,
      countryName: match.countryName,
      location: match.location,
      businessType: match.businessType,
      overview:
        override?.overview ??
        `${match.companyName} (${match.businessType}, ${match.countryName})`,
      capabilitiesOrRequirements:
        match.partnerType === "supplier"
          ? (match.capabilities ?? [])
          : (match.purchasingInterests ?? []),
      categories: match.categories,
      products,
      verificationStatus: match.verificationStatus,
      verificationEvidence: override?.verificationEvidence ?? [
        match.verificationEvidenceSummary,
      ],
      certificates: match.certificates,
      riskIndicators: match.recommendation?.riskIndicators ?? [
        {
          level: "unavailable",
          label: "Risk assessment unavailable",
          detail: "No screening record attached in Phase 03 mock fixture.",
        },
      ],
      sources: match.recommendation?.evidenceReferences ?? [
        {
          sourceId: "src-demo-registry",
          sourceName: "TradeSphere Synthetic Partner Registry",
          retrievedAtIso: match.freshnessIso,
          mode: match.provenance,
        },
      ],
      provenance: match.provenance,
      freshnessIso: match.freshnessIso,
      recommendation: match.recommendation,
    };

    return structuredClone(profile);
  }

  return apiRequest<CompanyDetailProfile>(
    `/partners/${encodeURIComponent(options.id)}`,
    {
      method: "GET",
      token: options.token,
      signal: options.signal,
    },
  );
}
