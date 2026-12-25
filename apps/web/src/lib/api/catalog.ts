import { apiRequest, getApiMode } from "@/lib/api/client";
import { CATALOG_PRODUCTS_FIXTURE } from "@/lib/fixtures/catalog";
import type {
  OrganizationSummary,
  ProductInput,
  ProductItem,
  ProductStatus,
} from "@/lib/types/platform";

const mockCatalogStore: ProductItem[] = structuredClone(
  CATALOG_PRODUCTS_FIXTURE,
);

export interface ProductFilterParams {
  search?: string;
  category?: string;
  countryCode?: string;
}

interface BackendProductRecord {
  id: string;
  organizationId: string;
  organization?: { legalName?: string; tradeName?: string };
  category?: { name?: string };
  sku: string;
  name: string;
  shortDescription?: string;
  hsCode?: string | null;
  hsCodeSource?: string | null;
  countryOfOriginCode?: string;
  moqQuantity?: string | number;
  unitOfMeasureCode?: string;
  currencyCode?: string;
  unitPriceMin?: string;
  leadTimeMinDays?: number | null;
  leadTimeMaxDays?: number | null;
  status?: string;
  isDemoData?: boolean;
  updatedAt?: string;
}

function mapProductStatus(raw?: string): ProductStatus {
  if (raw === "PUBLISHED" || raw === "active") return "active";
  if (raw === "PAUSED" || raw === "ARCHIVED" || raw === "paused") return "paused";
  return "draft";
}

function adaptBackendProduct(raw: BackendProductRecord): ProductItem {
  const specs = [];
  if (raw.leadTimeMinDays) {
    specs.push({
      label: "Lead time",
      value: raw.leadTimeMaxDays
        ? `${raw.leadTimeMinDays}–${raw.leadTimeMaxDays} days`
        : `${raw.leadTimeMinDays} days`,
    });
  }

  return {
    id: raw.id,
    sku: raw.sku,
    name: raw.name,
    category: raw.category?.name ?? "General",
    supplierId: raw.organizationId,
    supplierName:
      raw.organization?.tradeName ||
      raw.organization?.legalName ||
      raw.organizationId,
    countryCode: raw.countryOfOriginCode ?? "—",
    countryName: raw.countryOfOriginCode ?? "—",
    moq: Math.max(1, Math.round(Number(raw.moqQuantity ?? 1))),
    moqUnit: raw.unitOfMeasureCode ?? "pcs",
    indicativeUnitPrice: raw.unitPriceMin ?? "0.00",
    currency: raw.currencyCode ?? "USD",
    status: mapProductStatus(raw.status),
    description: raw.shortDescription ?? "",
    packaging: "Standard export packaging",
    images: [],
    specifications: specs,
    certificates: [],
    hsCodeCandidate: raw.hsCode ?? null,
    hsCodeSource: raw.hsCodeSource ?? null,
    provenance: raw.isDemoData ? "DEMO DATA" : "LIVE SOURCE",
    updatedAtIso: raw.updatedAt ?? new Date().toISOString(),
  };
}

export async function fetchProducts(options: {
  filters?: ProductFilterParams;
  viewerOrganization?: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<ProductItem[]> {
  const { filters, viewerOrganization } = options;

  if (getApiMode() === "mock") {
    const query = filters?.search?.trim().toLowerCase() ?? "";
    const category = filters?.category?.trim() ?? "";
    const country = filters?.countryCode?.trim() ?? "";

    return structuredClone(
      mockCatalogStore.filter((item) => {
        if (item.status !== "active") {
          const isOwner =
            viewerOrganization?.role === "supplier" &&
            viewerOrganization.id === item.supplierId;
          const isAdmin = viewerOrganization?.role === "admin";
          if (!isOwner && !isAdmin) return false;
        }
        if (category && item.category !== category) return false;
        if (country && item.countryCode !== country) return false;
        if (query) {
          const haystack = [
            item.name,
            item.sku,
            item.supplierName,
            item.category,
            item.hsCodeCandidate ?? "",
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      }),
    );
  }

  const params = new URLSearchParams();
  if (filters?.search?.trim()) params.set("search", filters.search.trim());
  if (filters?.countryCode) params.set("countryOfOriginCode", filters.countryCode);

  const queryStr = params.toString();
  const res = await apiRequest<{ items: BackendProductRecord[] }>(
    queryStr ? `/products?${queryStr}` : "/products",
    {
      method: "GET",
      token: options.token,
      organizationId: viewerOrganization?.id,
      signal: options.signal,
    },
  );
  return (res.items ?? []).map(adaptBackendProduct);
}

export async function fetchProductById(options: {
  id: string;
  viewerOrganization?: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<ProductItem> {
  if (getApiMode() === "mock") {
    const found = mockCatalogStore.find((item) => item.id === options.id);
    if (!found) {
      throw new Error("Product not found in mock catalog.");
    }
    if (found.status !== "active") {
      const isOwner =
        options.viewerOrganization?.role === "supplier" &&
        options.viewerOrganization.id === found.supplierId;
      const isAdmin = options.viewerOrganization?.role === "admin";
      if (!isOwner && !isAdmin) {
        throw new Error(
          "This product listing is not published for buyer access.",
        );
      }
    }
    return structuredClone(found);
  }

  const raw = await apiRequest<BackendProductRecord>(
    `/products/${encodeURIComponent(options.id)}`,
    {
      method: "GET",
      token: options.token,
      organizationId: options.viewerOrganization?.id,
      signal: options.signal,
    },
  );
  return adaptBackendProduct(raw);
}

export async function createProduct(options: {
  input: ProductInput;
  supplierOrg: OrganizationSummary;
  token?: string;
  signal?: AbortSignal;
}): Promise<ProductItem> {
  if (getApiMode() === "mock") {
    const created: ProductItem = {
      id: `prod-${Date.now()}`,
      ...options.input,
      supplierId: options.supplierOrg.id,
      supplierName: options.supplierOrg.name,
      countryCode: options.supplierOrg.countryCode,
      countryName:
        options.supplierOrg.countryCode === "IN"
          ? "India"
          : options.supplierOrg.countryCode,
      images: [],
      hsCodeCandidate: null,
      hsCodeSource: null,
      provenance: "DEMO DATA",
      updatedAtIso: new Date().toISOString(),
    };
    mockCatalogStore.unshift(created);
    return structuredClone(created);
  }

  const raw = await apiRequest<BackendProductRecord>(
    `/organizations/${encodeURIComponent(options.supplierOrg.id)}/products`,
    {
      method: "POST",
      body: {
        sku: options.input.sku,
        name: options.input.name,
        shortDescription: options.input.description,
        moqQuantity: String(options.input.moq),
        unitOfMeasureCode: options.input.moqUnit,
        currencyCode: options.input.currency,
        unitPriceMin: options.input.indicativeUnitPrice,
      },
      token: options.token,
      organizationId: options.supplierOrg.id,
      signal: options.signal,
    },
  );
  return adaptBackendProduct(raw);
}

export async function updateProduct(options: {
  id: string;
  input: ProductInput;
  organizationId?: string;
  token?: string;
  signal?: AbortSignal;
}): Promise<ProductItem> {
  if (getApiMode() === "mock") {
    const index = mockCatalogStore.findIndex((item) => item.id === options.id);
    if (index === -1) {
      throw new Error("Product not found in mock catalog.");
    }
    const updated: ProductItem = {
      ...mockCatalogStore[index],
      ...options.input,
      updatedAtIso: new Date().toISOString(),
    };
    mockCatalogStore[index] = updated;
    return structuredClone(updated);
  }

  if (!options.organizationId) {
    throw new Error("Organization context required to update a product.");
  }

  const raw = await apiRequest<BackendProductRecord>(
    `/organizations/${encodeURIComponent(options.organizationId)}/products/${encodeURIComponent(options.id)}`,
    {
      method: "PATCH",
      body: {
        name: options.input.name,
        shortDescription: options.input.description,
        moqQuantity: String(options.input.moq),
        unitPriceMin: options.input.indicativeUnitPrice,
      },
      token: options.token,
      organizationId: options.organizationId,
      signal: options.signal,
    },
  );
  return adaptBackendProduct(raw);
}
