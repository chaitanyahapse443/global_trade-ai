"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  Building2,
  Info,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import {
  fetchDiscoveryPartners,
  type PartnerSortOption,
} from "@/lib/api/discovery";
import { useAuth } from "@/lib/auth/auth-context";
import type {
  DiscoveryPartnerSummary,
  PartnerType,
} from "@/lib/types/platform";

const CATEGORIES = [
  "Apparel & Textiles",
  "Industrial Equipment",
  "Metals & Hardware",
];

const COUNTRIES = [
  { code: "IN", label: "India (IN)" },
  { code: "AE", label: "United Arab Emirates (AE)" },
  { code: "IT", label: "Italy (IT)" },
  { code: "DE", label: "Germany (DE)" },
];

export function PartnerDirectoryTab({
  partnerType,
}: {
  partnerType: PartnerType;
}) {
  const { session, signOut } = useAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [sortBy, setSortBy] = useState<PartnerSortOption>("rank");

  const [partners, setPartners] = useState<DiscoveryPartnerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();

    fetchDiscoveryPartners({
      partnerType,
      filters: { search, category, countryCode, sortBy },
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setPartners(result);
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
              : `Unable to load ${partnerType} directory.`,
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [session, partnerType, search, category, countryCode, sortBy, reloadTick, signOut]);

  return (
    <div className="space-y-5">
      {/* Recommendation & evidence boundary notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <span>
          {partnerType === "supplier"
            ? "Supplier rankings and match scores shown below are illustrative sample outputs. Match scores reflect commercial suitability, not business trustworthiness; review verification evidence and risk indicators separately."
            : "Buyer records represent synthetic entities with documented purchasing intent evidence. Historical trading companies without active intent evidence are excluded."}
        </span>
      </div>

      {/* Filters & sorting */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
              />
              <input
                type="search"
                aria-label={`Search ${partnerType}s`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${partnerType} name, location, or capabilities...`}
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
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter by country"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              >
                <option value="">All countries</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Sort partners"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as PartnerSortOption)}
                className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
              >
                <option value="rank">Sort: Rank</option>
                <option value="name">Sort: Name</option>
                <option value="country">Sort: Country</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* States */}
      {loading ? (
        <div className="space-y-4" aria-busy="true">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <AlertTriangle className="h-8 w-8 text-rose-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Unable to load {partnerType} directory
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
      ) : partners.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Building2 className="h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No matching {partnerType}s found
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Adjust your search terms or filters to view available records.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {partners.map((partner) => {
            const rec = partner.recommendation;
            const topRisk = rec?.riskIndicators[0];

            return (
              <Card key={partner.id}>
                <CardContent className="p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2.5">
                      {/* Header badges */}
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="neutral">{partner.provenance}</Badge>
                        <Badge
                          variant={
                            partner.verificationStatus === "verified"
                              ? "teal"
                              : "warning"
                          }
                        >
                          {partner.verificationStatus === "verified"
                            ? "Demo verified"
                            : "Demo pending review"}
                        </Badge>
                        {partner.partnerType === "buyer" &&
                          partner.hasActiveIntentEvidence && (
                            <Badge variant="info">
                              Active intent evidenced
                            </Badge>
                          )}
                        {rec && (
                          <Badge variant="info">
                            Suitability: {rec.matchScore}/100 (Rank #{rec.rank}
                            {rec.isIllustrative ? " • Illustrative" : ""})
                          </Badge>
                        )}
                      </div>

                      <div>
                        <h2 className="text-lg font-semibold text-slate-900">
                          <Link
                            href={`/discover/companies/${partner.id}`}
                            className="hover:text-[#2563EB]"
                          >
                            {partner.companyName}
                          </Link>
                        </h2>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {partner.location}, {partner.countryName} (
                            {partner.countryCode})
                          </span>
                          <span>• {partner.businessType}</span>
                          <span>• {partner.categories.join(", ")}</span>
                        </p>
                      </div>

                      {/* Capabilities or Purchasing requirements */}
                      {partner.partnerType === "supplier" ? (
                        <div className="grid grid-cols-1 gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs sm:grid-cols-3">
                          <div className="sm:col-span-2">
                            <span className="block font-medium text-[#64748B]">
                              Capabilities
                            </span>
                            <span className="mt-0.5 block text-slate-800">
                              {partner.capabilities?.join(" • ") ||
                                "Not specified"}
                            </span>
                          </div>
                          <div>
                            <span className="block font-medium text-[#64748B]">
                              MOQ & lead time
                            </span>
                            <span className="mt-0.5 block text-slate-800">
                              {partner.moqSummary || "N/A"} •{" "}
                              {partner.leadTimeSummary || "N/A"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs sm:grid-cols-2">
                          <div>
                            <span className="block font-medium text-[#64748B]">
                              Purchasing interests
                            </span>
                            <span className="mt-0.5 block text-slate-800">
                              {partner.purchasingInterests?.join(" • ") ||
                                "Not specified"}
                            </span>
                          </div>
                          <div>
                            <span className="block font-medium text-[#64748B]">
                              Requirements & opportunity
                            </span>
                            <span className="mt-0.5 block text-slate-800">
                              {partner.purchasingRequirements ||
                                partner.opportunitySummary ||
                                "Not specified"}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Evidence, certificates, risk summary */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#64748B]">
                        <span>
                          <strong className="font-medium text-slate-700">
                            Evidence:
                          </strong>{" "}
                          {partner.verificationEvidenceSummary}
                        </span>
                        {partner.certificates.length > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Award className="h-3.5 w-3.5 text-[#087F83]" />
                            {partner.certificates.join(", ")}
                          </span>
                        )}
                        {topRisk && (
                          <span className="inline-flex items-center gap-1 text-slate-700">
                            <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                            Risk: {topRisk.label}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                      <Link
                        href={`/discover/companies/${partner.id}`}
                        className="inline-flex h-9 items-center rounded-lg bg-[#142942] px-4 text-xs font-medium text-white hover:bg-[#1D3857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                      >
                        View profile
                      </Link>
                      <span className="text-[11px] text-[#64748B]">
                        Updated {partner.freshnessIso.slice(0, 10)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
