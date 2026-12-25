"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  ProductInput,
  ProductItem,
  ProductSpecification,
  ProductStatus,
} from "@/lib/types/platform";

const CATEGORIES = [
  "Apparel & Textiles",
  "Industrial Equipment",
  "Metals & Hardware",
  "Agricultural Commodities",
  "Chemicals & Materials",
];

const CURRENCIES = ["USD", "EUR", "INR", "AED", "GBP"];

interface ProductFormModalProps {
  mode: "create" | "edit";
  initialProduct?: ProductItem;
  onClose: () => void;
  onSubmit: (input: ProductInput) => Promise<void>;
}

export function ProductFormModal({
  mode,
  initialProduct,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const [sku, setSku] = useState(initialProduct?.sku ?? "");
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [category, setCategory] = useState(
    initialProduct?.category ?? CATEGORIES[0],
  );
  const [moq, setMoq] = useState(String(initialProduct?.moq ?? 100));
  const [moqUnit, setMoqUnit] = useState(initialProduct?.moqUnit ?? "pcs");
  const [indicativeUnitPrice, setIndicativeUnitPrice] = useState(
    initialProduct?.indicativeUnitPrice ?? "",
  );
  const [currency, setCurrency] = useState(initialProduct?.currency ?? "USD");
  const [status, setStatus] = useState<ProductStatus>(
    initialProduct?.status ?? "active",
  );
  const [packaging, setPackaging] = useState(initialProduct?.packaging ?? "");
  const [description, setDescription] = useState(
    initialProduct?.description ?? "",
  );
  const [certificatesText, setCertificatesText] = useState(
    initialProduct?.certificates.join(", ") ?? "",
  );
  const [specifications, setSpecifications] = useState<ProductSpecification[]>(
    initialProduct?.specifications.length
      ? initialProduct.specifications
      : [{ label: "", value: "" }],
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleSpecChange(
    index: number,
    field: "label" | "value",
    next: string,
  ) {
    setSpecifications((prev) =>
      prev.map((spec, idx) => (idx === index ? { ...spec, [field]: next } : spec)),
    );
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!sku.trim() || !name.trim()) {
      setErrorMessage("SKU and product name are required.");
      return;
    }

    const parsedMoq = Number(moq);
    if (!Number.isInteger(parsedMoq) || parsedMoq <= 0) {
      setErrorMessage("Minimum order quantity must be a positive whole number.");
      return;
    }

    if (!/^\d+(\.\d{1,6})?$/.test(indicativeUnitPrice.trim())) {
      setErrorMessage(
        "Indicative unit price must be a valid positive decimal number.",
      );
      return;
    }

    if (!description.trim()) {
      setErrorMessage("Product description is required.");
      return;
    }

    const cleanedSpecs = specifications
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label.length > 0 && s.value.length > 0);

    const certificates = certificatesText
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      await onSubmit({
        sku: sku.trim(),
        name: name.trim(),
        category,
        moq: parsedMoq,
        moqUnit: moqUnit.trim() || "pcs",
        indicativeUnitPrice: indicativeUnitPrice.trim(),
        currency,
        status,
        description: description.trim(),
        packaging: packaging.trim() || "Standard export packaging",
        specifications: cleanedSpecs,
        certificates,
      });
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to save product.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="product-form-title"
              className="text-base font-semibold text-slate-900"
            >
              {mode === "create" ? "Add catalog product" : "Edit catalog product"}
            </h2>
            <p className="text-xs text-[#64748B]">
              Supplier listing fields • Backend enforces final authorization
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product form"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prod-sku"
                className="block text-xs font-medium text-slate-700"
              >
                SKU *
              </label>
              <input
                id="prod-sku"
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="DT-TSH-6109-180"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="prod-category"
                className="block text-xs font-medium text-slate-700"
              >
                Category *
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prod-name"
                className="block text-xs font-medium text-slate-700"
              >
                Product name *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Combed Cotton Crew-Neck T-Shirts (180 GSM)"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div>
              <label
                htmlFor="prod-moq"
                className="block text-xs font-medium text-slate-700"
              >
                Minimum order quantity *
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="prod-moq"
                  type="number"
                  min={1}
                  required
                  value={moq}
                  onChange={(e) => setMoq(e.target.value)}
                  className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
                <input
                  aria-label="MOQ unit"
                  type="text"
                  value={moqUnit}
                  onChange={(e) => setMoqUnit(e.target.value)}
                  placeholder="pcs"
                  className="w-24 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="prod-price"
                className="block text-xs font-medium text-slate-700"
              >
                Indicative unit price *
              </label>
              <div className="mt-1 flex gap-2">
                <select
                  aria-label="Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  id="prod-price"
                  type="text"
                  inputMode="decimal"
                  required
                  value={indicativeUnitPrice}
                  onChange={(e) => setIndicativeUnitPrice(e.target.value)}
                  placeholder="2.40"
                  className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="prod-status"
                className="block text-xs font-medium text-slate-700"
              >
                Catalog status
              </label>
              <select
                id="prod-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="paused">Paused</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="prod-packaging"
                className="block text-xs font-medium text-slate-700"
              >
                Packaging summary
              </label>
              <input
                id="prod-packaging"
                type="text"
                value={packaging}
                onChange={(e) => setPackaging(e.target.value)}
                placeholder="100 pcs per export carton"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prod-description"
                className="block text-xs font-medium text-slate-700"
              >
                Product description *
              </label>
              <textarea
                id="prod-description"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Material composition, manufacturing standards, and export readiness."
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prod-certs"
                className="block text-xs font-medium text-slate-700"
              >
                Certificates (comma-separated, optional)
              </label>
              <input
                id="prod-certs"
                type="text"
                value={certificatesText}
                onChange={(e) => setCertificatesText(e.target.value)}
                placeholder="OEKO-TEX Standard 100, ISO 9001:2015"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              />
            </div>
          </div>

          {/* Key specifications */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">
                Key specifications
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setSpecifications((prev) => [
                    ...prev,
                    { label: "", value: "" },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add row
              </Button>
            </div>

            {specifications.map((spec, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label={`Specification ${idx + 1} label`}
                  value={spec.label}
                  onChange={(e) =>
                    handleSpecChange(idx, "label", e.target.value)
                  }
                  placeholder="Attribute (e.g. Weight)"
                  className="w-1/2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
                <input
                  type="text"
                  aria-label={`Specification ${idx + 1} value`}
                  value={spec.value}
                  onChange={(e) =>
                    handleSpecChange(idx, "value", e.target.value)
                  }
                  placeholder="Value (e.g. 180 GSM)"
                  className="w-1/2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
                {specifications.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove specification ${idx + 1}`}
                    onClick={() =>
                      setSpecifications((prev) =>
                        prev.filter((_, i) => i !== idx),
                      )
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Saving..."
                : mode === "create"
                  ? "Create product"
                  : "Save changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
