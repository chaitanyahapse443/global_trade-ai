"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  BarChart3,
  ExternalLink,
  Info,
  Search,
} from "lucide-react";
import { AiContextLink } from "@/components/ai/ai-context-link";
import { MarketTrendChart } from "@/components/market-intelligence/market-trend-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api/client";
import { runMarketResearch } from "@/lib/api/market-intelligence";
import { useAuth } from "@/lib/auth/auth-context";
import type {
  MarketIntelligenceReport,
  MarketResearchQuery,
  RankedMarketRow,
  TradeDirection,
} from "@/lib/types/platform";

const REPORTING_PERIODS = ["2020–2024", "2021–2025", "2019–2023"];

const OPPORTUNITY_VARIANT: Record<
  RankedMarketRow["opportunityBand"],
  "teal" | "info" | "warning" | "neutral"
> = {
  High: "teal",
  "Medium-High": "info",
  Medium: "warning",
  Monitor: "neutral",
};

function formatUsdValue(val: number): string {
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  return `$${val.toLocaleString()}`;
}

export default function MarketIntelligencePage() {
  const { session, signOut } = useAuth();

  const [productOrCategory, setProductOrCategory] = useState(
    "Cotton T-shirts (Combed)",
  );
  const [hsCodeCandidate, setHsCodeCandidate] = useState("6109");
  const [originCountryCode, setOriginCountryCode] = useState("IN");
  const [destinationCountryCode, setDestinationCountryCode] = useState("");
  const [tradeDirection, setTradeDirection] =
    useState<TradeDirection>("export");
  const [reportingPeriod, setReportingPeriod] = useState(REPORTING_PERIODS[0]);

  const [report, setReport] = useState<MarketIntelligenceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;

    setValidationError(null);
    setApiError(null);

    if (!productOrCategory.trim()) {
      setValidationError("Enter a product or product category.");
      return;
    }
    if (!/^[A-Za-z]{2}$/.test(originCountryCode.trim())) {
      setValidationError("Origin country must be a 2-letter ISO code (e.g. IN).");
      return;
    }
    if (
      destinationCountryCode.trim() &&
      !/^[A-Za-z]{2}$/.test(destinationCountryCode.trim())
    ) {
      setValidationError(
        "Destination country must be a 2-letter ISO code (e.g. DE) or left blank.",
      );
      return;
    }

    const query: MarketResearchQuery = {
      productOrCategory: productOrCategory.trim(),
      hsCodeCandidate: hsCodeCandidate.trim() || undefined,
      originCountryCode: originCountryCode.trim().toUpperCase(),
      destinationCountryCode: destinationCountryCode.trim()
        ? destinationCountryCode.trim().toUpperCase()
        : undefined,
      tradeDirection,
      reportingPeriod,
    };

    setLoading(true);
    try {
      const result = await runMarketResearch({
        query,
        token: session.accessToken,
      });
      setReport(result);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        signOut("expired");
        return;
      }
      setApiError(
        err instanceof ApiClientError
          ? `${err.message} (${err.code})`
          : err instanceof Error
            ? err.message
            : "Unable to complete market research query.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Market Intelligence
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Evaluate trade flows, market concentration, and indicative tariff
            access.
          </p>
        </div>
        <AiContextLink
          workflow="market_research"
          label="Analyze this market"
          context={productOrCategory}
        />
      </div>

      {/* Research input form */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#142942]" />
            <h2 className="text-base font-semibold text-slate-900">
              Research parameters
            </h2>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
              <div className="sm:col-span-2">
                <label
                  htmlFor="mi-product"
                  className="block text-xs font-medium text-slate-700"
                >
                  Product or category *
                </label>
                <input
                  id="mi-product"
                  type="text"
                  required
                  value={productOrCategory}
                  onChange={(e) => setProductOrCategory(e.target.value)}
                  placeholder="e.g. Cotton T-shirts or Industrial valves"
                  className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="mi-hs"
                  className="block text-xs font-medium text-slate-700"
                >
                  HS-code candidate
                </label>
                <input
                  id="mi-hs"
                  type="text"
                  value={hsCodeCandidate}
                  onChange={(e) => setHsCodeCandidate(e.target.value)}
                  placeholder="6109"
                  className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="mi-origin"
                  className="block text-xs font-medium text-slate-700"
                >
                  Origin ISO *
                </label>
                <input
                  id="mi-origin"
                  type="text"
                  maxLength={2}
                  required
                  value={originCountryCode}
                  onChange={(e) =>
                    setOriginCountryCode(e.target.value.toUpperCase())
                  }
                  placeholder="IN"
                  className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="mi-dest"
                  className="block text-xs font-medium text-slate-700"
                >
                  Destination ISO
                </label>
                <input
                  id="mi-dest"
                  type="text"
                  maxLength={2}
                  value={destinationCountryCode}
                  onChange={(e) =>
                    setDestinationCountryCode(e.target.value.toUpperCase())
                  }
                  placeholder="Optional (DE)"
                  className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="mi-direction"
                  className="block text-xs font-medium text-slate-700"
                >
                  Direction & period
                </label>
                <div className="mt-1 flex gap-1.5">
                  <select
                    id="mi-direction"
                    aria-label="Trade direction"
                    value={tradeDirection}
                    onChange={(e) =>
                      setTradeDirection(e.target.value as TradeDirection)
                    }
                    className="w-1/2 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                  >
                    <option value="export">Export</option>
                    <option value="import">Import</option>
                  </select>
                  <select
                    aria-label="Historical reporting period"
                    value={reportingPeriod}
                    onChange={(e) => setReportingPeriod(e.target.value)}
                    className="w-1/2 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-2 focus:outline-[#2563EB]/25"
                  >
                    {REPORTING_PERIODS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {validationError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                {validationError}
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit" disabled={loading}>
                <Search className="h-4 w-4" />
                {loading ? "Running research..." : "Run market research"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {apiError && (
        <Card>
          <CardContent className="flex items-center gap-3 py-6 text-sm text-rose-800">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>{apiError}</span>
          </CardContent>
        </Card>
      )}

      {!report && !loading && !apiError && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-[#64748B]">
            Enter a product or HS-code candidate above and click{" "}
            <strong className="font-medium text-slate-900">
              Run market research
            </strong>{" "}
            to inspect historical trade rankings, trends, and source provenance.
          </CardContent>
        </Card>
      )}

      {report && (
        <div className="space-y-6">
          {/* Summary & historical disclaimer */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  {report.classificationSummary}
                </h2>
                <Badge variant="info">{report.dataMode}</Badge>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                Reporting period: {report.reportingPeriod} • Source:{" "}
                {report.sourceProvider}
              </p>
            </div>
          </div>

          {/* Ranked Markets Table */}
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Ranked target markets
              </h2>
              <Badge variant="neutral">{report.dataMode}</Badge>
            </CardHeader>
            <CardContent className="pt-3">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-[#64748B]">
                      <th className="py-2.5 pr-3">Rank</th>
                      <th className="py-2.5 pr-4">Market</th>
                      <th className="py-2.5 pr-4">Trade value</th>
                      <th className="py-2.5 pr-4">Annual growth</th>
                      <th className="py-2.5 pr-4">5Y CAGR</th>
                      <th className="py-2.5 pr-4">Share</th>
                      <th className="py-2.5 pr-4">HHI</th>
                      <th className="py-2.5 pr-4">Indicative tariff</th>
                      <th className="py-2.5 text-right">Opportunity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.rankedMarkets.map((row) => (
                      <tr key={row.countryCode} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3 font-medium text-slate-700">
                          {row.rank}
                        </td>
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          {row.countryName} ({row.countryCode})
                        </td>
                        <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                          {row.currency} {formatUsdValue(row.tradeValueUsd)}
                        </td>
                        <td className="py-3 pr-4 text-[#087F83] whitespace-nowrap">
                          {row.annualGrowthPct !== null
                            ? `+${row.annualGrowthPct.toFixed(1)}%`
                            : "Unavailable"}
                        </td>
                        <td className="py-3 pr-4 text-[#087F83] whitespace-nowrap">
                          {row.fiveYearCagrPct !== null
                            ? `+${row.fiveYearCagrPct.toFixed(1)}%`
                            : "Unavailable"}
                        </td>
                        <td className="py-3 pr-4 text-slate-700">
                          {row.marketSharePct !== null
                            ? `${row.marketSharePct.toFixed(1)}%`
                            : "Unavailable"}
                        </td>
                        <td className="py-3 pr-4 text-slate-700">
                          {row.hhiConcentration !== null
                            ? row.hhiConcentration.toFixed(2)
                            : "Unavailable"}
                        </td>
                        <td className="py-3 pr-4 text-slate-700">
                          {row.indicativeTariffPct !== null
                            ? `${row.indicativeTariffPct.toFixed(1)}%`
                            : "Unavailable"}
                        </td>
                        <td className="py-3 text-right">
                          <Badge variant={OPPORTUNITY_VARIANT[row.opportunityBand]}>
                            {row.opportunityBand}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Chart + Provenance & Limitations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <MarketTrendChart
                series={report.trendSeries}
                primaryMarketName={report.primaryMarketName}
                comparisonMarketName={report.comparisonMarketName}
                dataMode={report.dataMode}
              />
            </div>

            <div className="space-y-6 lg:col-span-5">
              <Card>
                <CardHeader className="border-b border-slate-100 pb-3">
                  <h2 className="text-base font-semibold text-slate-900">
                    Market access & provenance
                  </h2>
                </CardHeader>
                <CardContent className="pt-4 space-y-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Indicative market-access notes
                    </p>
                    <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                      {report.marketAccessNotes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="border-t border-slate-100 pt-3 space-y-1 text-[#64748B]">
                    <p>
                      <strong className="text-slate-800">Provider:</strong>{" "}
                      {report.sourceProvider}
                    </p>
                    <p>
                      <strong className="text-slate-800">Retrieved:</strong>{" "}
                      {report.retrievedAtIso}
                    </p>
                    <p>
                      <a
                        href={report.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                      >
                        Source reference
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </p>
                  </div>

                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1.5 text-amber-950">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <Info className="h-3.5 w-3.5 shrink-0" />
                      Limitations & missing data
                    </p>
                    <ul className="list-disc pl-4 space-y-1">
                      {report.limitations.map((lim) => (
                        <li key={lim}>{lim}</li>
                      ))}
                      {report.missingDataIndicators.map((miss) => (
                        <li key={miss}>{miss}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
