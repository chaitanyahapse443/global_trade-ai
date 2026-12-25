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
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import { fetchCompanyDetail } from "@/lib/api/discovery";
import { useAuth } from "@/lib/auth/auth-context";
import type { CompanyDetailProfile, RiskLevel } from "@/lib/types/platform";

const RISK_BADGE: Record<
  RiskLevel,
  { label: string; variant: "teal" | "warning" | "danger" | "neutral" }
> = {
  low: { label: "Low", variant: "teal" },
  moderate: { label: "Moderate", variant: "warning" },
  review_required: { label: "Review required", variant: "danger" },
  unavailable: { label: "Unavailable", variant: "neutral" },
};

export default function CompanyDetailPage() {
  const params = useParams<{ id: string }>();
  const companyId = params?.id ?? "";
  const { session, signOut } = useAuth();

  const [company, setCompany] = useState<CompanyDetailProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !companyId) return;
    const controller = new AbortController();

    fetchCompanyDetail({
      id: companyId,
      token: session.accessToken,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setCompany(result);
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
              : "Unable to load company profile.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [session, companyId, signOut]);

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-6 w-44 animate-pulse rounded bg-slate-200" />
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (errorMessage || !company) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            Company profile unavailable
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {errorMessage ?? "The requested partner profile was not found."}
          </p>
          <Link
            href="/discover"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Discover
          </Link>
        </CardContent>
      </Card>
    );
  }

  const rec = company.recommendation;

  return (
    <div className="space-y-6">
      {/* Top breadcrumb + disabled outreach boundary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discover
        </Link>

        {company.partnerType === "supplier" &&
        (session?.activeOrganization.role === "buyer" ||
          session?.activeOrganization.role === "admin") ? (
          <Link
            href={`/rfqs/new?supplierId=${encodeURIComponent(company.id)}`}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white shadow-xs hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <FileText className="h-4 w-4" />
            Request quotation
          </Link>
        ) : (
          <Button
            variant="outline"
            disabled
            title="Direct outreach is unavailable; buyer role required for RFQ invitations"
          >
            <FileText className="h-4 w-4" />
            {company.partnerType === "supplier"
              ? "Buyer role required for RFQ"
              : "Direct outreach unavailable"}
          </Button>
        )}
      </div>

      {/* Overview Header Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">
              {company.partnerType === "supplier" ? "Supplier" : "Buyer"}
            </Badge>
            <Badge variant="neutral">{company.provenance}</Badge>
            <Badge
              variant={
                company.verificationStatus === "verified" ? "teal" : "warning"
              }
            >
              {company.verificationStatus === "verified"
                ? "Demo verified"
                : "Demo pending review"}
            </Badge>
          </div>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
            {company.companyName}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#64748B]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {company.location}, {company.countryName} ({company.countryCode})
            </span>
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-4 w-4" />
              {company.businessType}
            </span>
          </p>
          <p className="mt-4 text-sm leading-relaxed text-slate-700">
            {company.overview}
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Capabilities or purchasing requirements */}
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                {company.partnerType === "supplier"
                  ? "Manufacturing & supply capabilities"
                  : "Purchasing requirements & interests"}
              </h2>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              {company.capabilitiesOrRequirements.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No details provided for this profile.
                </p>
              ) : (
                <ul className="space-y-2 text-sm text-slate-800">
                  {company.capabilitiesOrRequirements.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#087F83]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-medium text-[#64748B]">
                  Active categories
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {company.categories.map((cat) => (
                    <Badge key={cat} variant="neutral">
                      {cat}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Products */}
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Associated catalog products
              </h2>
            </CardHeader>
            <CardContent className="pt-4">
              {company.products.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No catalog products linked to this organization.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {company.products.map((prod) => (
                    <li
                      key={prod.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/discover/${prod.id}`}
                          className="text-sm font-medium text-[#2563EB] hover:underline"
                        >
                          {prod.name}
                        </Link>
                        <p className="text-xs text-[#64748B]">
                          SKU: {prod.sku} • MOQ {prod.moq.toLocaleString()}{" "}
                          {prod.moqUnit} • {prod.currency}{" "}
                          {prod.indicativeUnitPrice}
                        </p>
                      </div>
                      <Package className="h-4 w-4 shrink-0 text-slate-400" />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Illustrative Recommendation Breakdown */}
          {rec && (
            <Card>
              <CardHeader className="border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900">
                    Partner matching breakdown
                  </h2>
                  {rec.isIllustrative && (
                    <Badge variant="warning">Illustrative sample</Badge>
                  )}
                </div>
                <Badge variant="info">
                  Suitability: {rec.matchScore}/100 (Rank #{rec.rank})
                </Badge>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 text-xs">
                <p className="text-[#64748B]">
                  Commercial suitability score does not represent a probability
                  of trustworthiness. Review missing information and risk
                  indicators separately.
                </p>

                <div>
                  <p className="font-semibold text-slate-900">
                    Positive matching factors
                  </p>
                  <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                    {rec.positiveFactors.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>

                {rec.missingInformation.length > 0 && (
                  <div>
                    <p className="font-semibold text-amber-800">
                      Missing information
                    </p>
                    <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                      {rec.missingInformation.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {rec.eligibilityConstraints.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-900">
                      Eligibility constraints
                    </p>
                    <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                      {rec.eligibilityConstraints.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column: Verification, Certificates, Risk, Sources */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Verification evidence & certificates
              </h2>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 text-sm">
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  Verification evidence
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                  {company.verificationEvidence.map((ev) => (
                    <li key={ev}>• {ev}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-medium text-[#64748B]">
                  Certificates
                </p>
                {company.certificates.length === 0 ? (
                  <p className="mt-1 text-xs text-[#64748B]">
                    No certificates on file.
                  </p>
                ) : (
                  <ul className="mt-1.5 space-y-1">
                    {company.certificates.map((cert) => (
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Observed risk indicators
                </h2>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {company.riskIndicators.map((risk) => {
                const badge = RISK_BADGE[risk.level];
                return (
                  <div
                    key={risk.label}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {risk.label}
                      </span>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">{risk.detail}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Source provenance
              </h2>
            </CardHeader>
            <CardContent className="pt-4 space-y-2 text-xs text-[#64748B]">
              {company.sources.map((src) => (
                <div key={src.sourceId} className="space-y-0.5">
                  <p className="font-medium text-slate-800">{src.sourceName}</p>
                  <p>
                    Mode: {src.mode} • Retrieved{" "}
                    {src.retrievedAtIso.slice(0, 10)}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
