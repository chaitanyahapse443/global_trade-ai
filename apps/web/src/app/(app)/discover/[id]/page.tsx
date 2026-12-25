"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  FileText,
  MapPin,
  Package,
  Pencil,
} from "lucide-react";
import { ProductFormModal } from "@/components/catalog/product-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { fetchProductById, updateProduct } from "@/lib/api/catalog";
import { ApiClientError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import type { ProductInput, ProductItem } from "@/lib/types/platform";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id ?? "";
  const { session, signOut } = useAuth();
  const activeOrg = session?.activeOrganization;

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !productId) return;
    const controller = new AbortController();

    fetchProductById({
      id: productId,
      viewerOrganization: activeOrg,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setProduct(result);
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
              : "Unable to load product details.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [session, activeOrg, productId, signOut]);

  async function handleUpdate(input: ProductInput) {
    if (!session || !product) return;
    const updated = await updateProduct({
      id: product.id,
      input,
      organizationId: activeOrg?.id,
      token: session.accessToken,
    });
    setProduct(updated);
    setSaveFeedback("Product details updated.");
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-6 w-40 animate-pulse rounded bg-slate-200" />
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (errorMessage || !product) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            Product unavailable
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {errorMessage ?? "The requested product could not be found."}
          </p>
          <Link
            href="/discover"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to catalog
          </Link>
        </CardContent>
      </Card>
    );
  }

  const canEdit =
    activeOrg?.role === "supplier" && activeOrg.id === product.supplierId;

  return (
    <div className="space-y-6">
      {/* Breadcrumb + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to product catalog
        </Link>

        <div className="flex items-center gap-2">
          {canEdit && (
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" />
              Edit product
            </Button>
          )}
          {(activeOrg?.role === "buyer" || activeOrg?.role === "admin") && (
            <Link
              href={`/rfqs/new?productId=${encodeURIComponent(product.id)}`}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white shadow-xs hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <FileText className="h-4 w-4" />
              Request quotation
            </Link>
          )}
        </div>
      </div>

      {saveFeedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{saveFeedback}</span>
        </div>
      )}

      {/* Main layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Image, description, specifications */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col gap-5 sm:flex-row">
                <div className="flex h-36 w-full sm:w-40 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                  <Package className="h-10 w-10" />
                  <span className="mt-1.5 text-xs font-medium">
                    No product images
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="teal">{product.status}</Badge>
                    <Badge variant="neutral">{product.provenance}</Badge>
                    <span className="font-mono text-xs text-[#64748B]">
                      SKU: {product.sku}
                    </span>
                  </div>
                  <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                    {product.name}
                  </h1>
                  <p className="mt-1 text-sm text-[#64748B]">
                    {product.category}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    {product.description}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Specifications & packaging
              </h2>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              {product.specifications.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No technical specifications provided by supplier.
                </p>
              ) : (
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {product.specifications.map((spec) => (
                    <div
                      key={spec.label}
                      className="rounded-lg border border-slate-100 bg-slate-50/70 p-3"
                    >
                      <dt className="text-xs font-medium text-[#64748B]">
                        {spec.label}
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-slate-900">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-medium text-[#64748B]">
                  Packaging information
                </p>
                <p className="mt-1 text-sm text-slate-900">
                  {product.packaging || "Not specified"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Commercial terms, supplier, certificates, HS code */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Indicative commercial terms
              </h2>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Indicative unit price</span>
                <span className="text-base font-semibold text-slate-900">
                  {product.currency} {product.indicativeUnitPrice} /{" "}
                  {product.moqUnit}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Minimum order (MOQ)</span>
                <span className="font-medium text-slate-900">
                  {product.moq.toLocaleString()} {product.moqUnit}
                </span>
              </div>
              <p className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-[#64748B]">
                Use Request quotation to initiate an RFQ and compare supplier
                landed-cost offers.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Supplier & compliance metadata
              </h2>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 text-sm">
              <div>
                <p className="text-xs font-medium text-[#64748B]">Supplier</p>
                <p className="mt-1 flex items-center gap-1.5 font-medium text-slate-900">
                  <Building2 className="h-4 w-4 text-[#142942]" />
                  {product.supplierName}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5" />
                  {product.countryName} ({product.countryCode})
                </p>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-medium text-[#64748B]">
                  Certificates
                </p>
                {product.certificates.length === 0 ? (
                  <p className="mt-1 text-xs text-[#64748B]">
                    No certificates attached.
                  </p>
                ) : (
                  <ul className="mt-1.5 space-y-1">
                    {product.certificates.map((cert) => (
                      <li
                        key={cert}
                        className="flex items-center gap-1.5 text-xs text-slate-800"
                      >
                        <Award className="h-3.5 w-3.5 text-[#087F83]" />
                        {cert}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-medium text-[#64748B]">
                  HS-code candidate
                </p>
                {product.hsCodeCandidate ? (
                  <div className="mt-1">
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      {product.hsCodeCandidate}
                    </span>
                    {product.hsCodeSource && (
                      <p className="text-xs text-[#64748B]">
                        Source: {product.hsCodeSource}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-[#64748B]">
                    Not assigned — pending authorized HS classification.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {editOpen && (
        <ProductFormModal
          mode="edit"
          initialProduct={product}
          onClose={() => setEditOpen(false)}
          onSubmit={handleUpdate}
        />
      )}
    </div>
  );
}
