import { apiRequest, getApiMode } from "@/lib/api/client";
import { ORGANIZATION_PROFILES_FIXTURE } from "@/lib/fixtures/organization";
import type {
  BusinessType,
  OrganizationProfile,
  OrganizationUpdateInput,
  VerificationStatus,
} from "@/lib/types/platform";

const mockOrganizationStore: Record<string, OrganizationProfile> = structuredClone(
  ORGANIZATION_PROFILES_FIXTURE,
);

interface BackendOrgResponse {
  id: string;
  legalName: string;
  tradeName?: string;
  organizationType?: string;
  primaryCountryCode?: string;
  contactEmail?: string;
  websiteUrl?: string;
  isBuyer?: boolean;
  isSupplier?: boolean;
  isDemoData?: boolean;
  verificationStatus?: string;
  identifiers?: {
    identifierType: string;
    identifierValue: string;
    verificationStatus?: string;
  }[];
}

function mapOrgType(raw?: string, isBuyer?: boolean, isSupplier?: boolean): BusinessType {
  if (raw === "MANUFACTURER") return "Manufacturer";
  if (raw === "TRADING_COMPANY") return "Trading Company";
  if (raw === "SERVICE_PROVIDER") return "Service Provider";
  if (isSupplier && !isBuyer) return "Exporter";
  return "Importer";
}

function mapVerificationStatus(raw?: string): VerificationStatus {
  if (raw === "VERIFIED" || raw === "APPROVED") return "verified";
  if (raw === "PENDING" || raw === "UNDER_REVIEW") return "pending_review";
  return "unverified";
}

function adaptBackendOrg(raw: BackendOrgResponse): OrganizationProfile {
  return {
    id: raw.id,
    name: raw.tradeName || raw.legalName,
    legalName: raw.legalName,
    role: raw.isSupplier && !raw.isBuyer ? "supplier" : "buyer",
    verificationStatus: mapVerificationStatus(raw.verificationStatus),
    countryCode: raw.primaryCountryCode ?? "—",
    countryName: raw.primaryCountryCode ?? "—",
    businessType: mapOrgType(raw.organizationType, raw.isBuyer, raw.isSupplier),
    contactEmail: raw.contactEmail ?? "",
    contactPhone: "",
    website: raw.websiteUrl ?? "",
    address: "",
    registrationIdentifiers: (raw.identifiers ?? []).map((id) => ({
      scheme: id.identifierType,
      value: id.identifierValue,
      isDemoPlaceholder: Boolean(raw.isDemoData),
    })),
    verificationDocuments: [],
    provenance: raw.isDemoData ? "DEMO DATA" : "LIVE SOURCE",
  };
}

export async function fetchOrganizationProfile(options: {
  organizationId: string;
  token?: string;
  signal?: AbortSignal;
}): Promise<OrganizationProfile> {
  if (getApiMode() === "mock") {
    const profile = mockOrganizationStore[options.organizationId];
    if (!profile) {
      throw new Error("Organization profile not found in mock fixtures.");
    }
    return structuredClone(profile);
  }

  const raw = await apiRequest<BackendOrgResponse>(
    `/organizations/${encodeURIComponent(options.organizationId)}`,
    {
      method: "GET",
      token: options.token,
      organizationId: options.organizationId,
      signal: options.signal,
    },
  );
  return adaptBackendOrg(raw);
}

export async function updateOrganizationProfile(options: {
  organizationId: string;
  input: OrganizationUpdateInput;
  token?: string;
  signal?: AbortSignal;
}): Promise<OrganizationProfile> {
  if (getApiMode() === "mock") {
    const existing = mockOrganizationStore[options.organizationId];
    if (!existing) {
      throw new Error("Organization profile not found in mock fixtures.");
    }
    const updated: OrganizationProfile = {
      ...existing,
      ...options.input,
    };
    mockOrganizationStore[options.organizationId] = updated;
    return structuredClone(updated);
  }

  const raw = await apiRequest<BackendOrgResponse>(
    `/organizations/${encodeURIComponent(options.organizationId)}`,
    {
      method: "PATCH",
      body: {
        legalName: options.input.legalName,
        primaryCountryCode: options.input.countryCode,
        contactEmail: options.input.contactEmail,
        websiteUrl: options.input.website || undefined,
      },
      token: options.token,
      organizationId: options.organizationId,
      signal: options.signal,
    },
  );
  return adaptBackendOrg(raw);
}
