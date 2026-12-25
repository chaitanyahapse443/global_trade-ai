"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { ProductFormModal } from "@/components/catalog/product-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  createProduct,
  fetchProducts,
  updateProduct,
} from "@/lib/api/catalog";
import { ApiClientError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import type {
  ProductInput,
  ProductItem,
  ProductStatus,
} from "@/lib/types/platform";

const STATUS_BADGE: Record<
  ProductStatus,
  { label: string; variant: "teal" | "warning" | "neutral" }
> = {
  active: { label: "Active", variant: "teal" },
  draft: { label: "Draft", variant: "warning" },
  paused: { label: "Paused", variant: "neutral" },
};

const FILTER_CATEGORIES = [
  "Apparel & Textiles",
  "Industrial Equipment",
  "Metals & Hardware",
  "Agricultural Commodities",
  "Chemicals & Materials",
];

const FILTER_COUNTRIES = [
  { code: "IN", label: "India (IN)" },
  { code: "AE", label: "United Arab Emirates (AE)" },
  { code: "IT", label: "Italy (IT)" },
  { code: "DE", label: "Germany (DE)" },
];

export function ProductCatalogTab() {
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;
  const isSupplier = activeOrg?.role === "supplier";

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [countryCode, setCountryCode] = useState("");

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [modalState, setModalState] = useState<
    | { open: false }
    | { open: true; mode: "create" }
    | { open: true; mode: "edit"; product: ProductItem }
  >({ open: false });
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();

    fetchProducts({
      filters: { search, category, countryCode },
      viewerOrganization: activeOrg,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setProducts(result);
          setErrorMessage(null);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError && err.status === 401) {
          signOut("expired");
          return;
        }
        setErrorMessage(
          err instanceof ApiClientError
            ? `${err.message} (${err.code})`
            : err instanceof Error
              ? err.message
              : "Unable to load product catalog.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [session, activeOrg, search, category, countryCode, reloadTick, signOut]);

  async function handleSaveProduct(input: ProductInput) {
    if (!session || !activeOrg) return;
    if (modalState.open && modalState.mode === "create") {
      await createProduct({
        input,
        supplierOrg: activeOrg,
        token: session.accessToken,
      });
      setFeedbackBanner("Product added to catalog.");
    } else if (modalState.open && modalState.mode === "edit") {
      await updateProduct({
        id: modalState.product.id,
        input,
        organizationId: activeOrg.id,
        token: session.accessToken,
      });
      setFeedbackBanner("Product listing updated.");
    }
    setReloadTick((t) => t + 1);
  }

  return (
    <div className="space-y-5">
      {isSupplier && (
        <div className="flex justify-end">
          <Button
            onClick={() => {
              setFeedbackBanner(null);
              setModalState({ open: true, mode: "create" });
            }}
          >
            <Plus className="h-4 w-4" />
            Add product
          </Button>
        </div>
      )}

      {feedbackBanner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{feedbackBanner}</span>
        </div>
      )}

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
              />
              <input
                type="search"
                aria-label="Search products"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by product name, SKU, supplier, or HS code..."
                className="block w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              >
                <option value="">All categories</option>
                {FILTER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by origin country"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              >
                <option value="">All origin countries</option>
                {FILTER_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
          aria-busy="true"
          aria-label="Loading product catalog"
        >
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <AlertTriangle className="h-8 w-8 text-rose-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Unable to load product catalog
            </h2>
            <p className="mt-1 max-w-md text-sm text-[#64748B]">
              {errorMessage}
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setLoading(true);
                setReloadTick((t) => t + 1);
              }}
              className="mt-4"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : products.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Package className="h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No matching products found
            </h2>
            <p className="mt-1 max-w-md text-sm text-[#64748B]">
              Try adjusting your search query, category, or origin country
              filter.
            </p>
            {(search || category || countryCode) && (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setCategory("");
                  setCountryCode("");
                }}
                className="mt-4"
              >
                Clear filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {products.map((product) => {
            const statusMeta = STATUS_BADGE[product.status];
            const canEdit =
              isSupplier && activeOrg?.id === product.supplierId;

            return (
              <Card key={product.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start gap-4">
                      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                        <Package className="h-6 w-6" />
                        <span className="mt-0.5 text-[9px] font-medium uppercase">
                          No image
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={statusMeta.variant}>
                            {statusMeta.label}
                          </Badge>
                          <Badge variant="neutral">{product.provenance}</Badge>
                          <span className="font-mono text-[11px] text-[#64748B]">
                            {product.sku}
                          </span>
                        </div>
                        <h2 className="mt-1.5 text-base font-semibold text-slate-900 leading-snug">
                          <Link
                            href={`/discover/${product.id}`}
                            className="hover:text-[#2563EB] focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded"
                          >
                            {product.name}
                          </Link>
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5" />
                            {product.supplierName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {product.countryName}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs">
                      <div>
                        <span className="block text-[#64748B]">
                          Indicative price
                        </span>
                        <span className="mt-0.5 block font-semibold text-slate-900">
                          {product.currency} {product.indicativeUnitPrice} /{" "}
                          {product.moqUnit}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[#64748B]">
                          Minimum order (MOQ)
                        </span>
                        <span className="mt-0.5 block font-semibold text-slate-900">
                          {product.moq.toLocaleString()} {product.moqUnit}
                        </span>
                      </div>
                      {product.specifications.slice(0, 2).map((spec) => (
                        <div key={spec.label}>
                          <span className="block text-[#64748B]">
                            {spec.label}
                          </span>
                          <span className="mt-0.5 block font-medium text-slate-800 truncate">
                            {spec.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="text-xs text-[#64748B]">
                      {product.hsCodeCandidate
                        ? `HS ${product.hsCodeCandidate}`
                        : "HS classification pending"}
                    </span>

                    <div className="flex items-center gap-2">
                      {canEdit && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setFeedbackBanner(null);
                            setModalState({
                              open: true,
                              mode: "edit",
                              product,
                            });
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                      )}
                      <Link
                        href={`/discover/${product.id}`}
                        className="inline-flex h-8 items-center rounded-lg bg-[#142942] px-3 text-xs font-medium text-white hover:bg-[#1D3857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                      >
                        View details
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {modalState.open && (
        <ProductFormModal
          mode={modalState.mode}
          initialProduct={
            modalState.mode === "edit" ? modalState.product : undefined
          }
          onClose={() => setModalState({ open: false })}
          onSubmit={handleSaveProduct}
        />
      )}
    </div>
  );
}
