"use client";

import { useState } from "react";
import { Building2, Factory, Package } from "lucide-react";
import { AiContextLink } from "@/components/ai/ai-context-link";
import { PartnerDirectoryTab } from "@/components/discover/partner-directory-tab";
import { ProductCatalogTab } from "@/components/discover/product-catalog-tab";

type DiscoverTab = "products" | "suppliers" | "buyers";

const TABS: { id: DiscoverTab; label: string; icon: typeof Package }[] = [
  { id: "products", label: "Products", icon: Package },
  { id: "suppliers", label: "Suppliers", icon: Factory },
  { id: "buyers", label: "Buyers", icon: Building2 },
];

export default function DiscoverPage() {
  const [activeTab, setActiveTab] = useState<DiscoverTab>("products");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Discover
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Explore B2B product listings, verified-format suppliers, and
            active-intent buyers.
          </p>
        </div>
        <AiContextLink
          workflow="partner_recommendations"
          label="Find suitable partners"
          context="Cotton T-shirts"
        />
      </div>

      {/* Workspace tabs */}
      <div
        role="tablist"
        aria-label="Discovery categories"
        className="flex flex-wrap gap-1 border-b border-slate-200"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                selected
                  ? "border-[#2563EB] text-[#2563EB]"
                  : "border-transparent text-[#64748B] hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "products" && <ProductCatalogTab />}
      {activeTab === "suppliers" && (
        <PartnerDirectoryTab partnerType="supplier" />
      )}
      {activeTab === "buyers" && <PartnerDirectoryTab partnerType="buyer" />}
    </div>
  );
}
