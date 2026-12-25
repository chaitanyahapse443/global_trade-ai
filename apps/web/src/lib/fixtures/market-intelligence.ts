import type {
  MarketIntelligenceReport,
  MarketResearchQuery,
} from "@/lib/types/platform";

/**
 * Centralized Phase 03 sample market intelligence fixtures.
 * Historical volumes are illustrative samples aligned with handbook corridors
 * and must not be presented as guaranteed future demand or live customs rates.
 */
export function buildMockMarketReport(
  query: MarketResearchQuery,
): MarketIntelligenceReport {
  const normalizedTerm = query.productOrCategory.trim().toLowerCase();
  const isValves =
    normalizedTerm.includes("valve") || query.hsCodeCandidate?.startsWith("8481");

  if (isValves) {
    return {
      query,
      classificationSummary: `Industrial Valves & Flow Control (${query.hsCodeCandidate || "HS 8481 candidate"}) • ${query.tradeDirection.toUpperCase()} from ${query.originCountryCode}`,
      primaryMarketName: "Saudi Arabia",
      comparisonMarketName: "United Arab Emirates",
      rankedMarkets: [
        {
          rank: 1,
          countryCode: "SA",
          countryName: "Saudi Arabia",
          tradeValueUsd: 1_840_000_000,
          currency: "USD",
          annualGrowthPct: 9.4,
          fiveYearCagrPct: 7.2,
          marketSharePct: 18.6,
          hhiConcentration: 0.14,
          indicativeTariffPct: 5.0,
          opportunityBand: "High",
        },
        {
          rank: 2,
          countryCode: "AE",
          countryName: "United Arab Emirates",
          tradeValueUsd: 1_210_000_000,
          currency: "USD",
          annualGrowthPct: 7.8,
          fiveYearCagrPct: 6.1,
          marketSharePct: 12.2,
          hhiConcentration: 0.16,
          indicativeTariffPct: 5.0,
          opportunityBand: "High",
        },
        {
          rank: 3,
          countryCode: "DE",
          countryName: "Germany",
          tradeValueUsd: 2_450_000_000,
          currency: "USD",
          annualGrowthPct: 3.1,
          fiveYearCagrPct: 2.8,
          marketSharePct: 24.7,
          hhiConcentration: 0.11,
          indicativeTariffPct: 2.7,
          opportunityBand: "Medium-High",
        },
        {
          rank: 4,
          countryCode: "US",
          countryName: "United States",
          tradeValueUsd: 4_120_000_000,
          currency: "USD",
          annualGrowthPct: 4.5,
          fiveYearCagrPct: 3.9,
          marketSharePct: 41.5,
          hhiConcentration: 0.19,
          indicativeTariffPct: null,
          opportunityBand: "Medium",
          dataNotes: "Tariff schedule varies by subheading",
        },
      ],
      trendSeries: [
        { periodLabel: "2020", primaryMarketUsd: 1_310_000_000, comparisonMarketUsd: 940_000_000 },
        { periodLabel: "2021", primaryMarketUsd: 1_440_000_000, comparisonMarketUsd: 1_010_000_000 },
        { periodLabel: "2022", primaryMarketUsd: 1_580_000_000, comparisonMarketUsd: 1_090_000_000 },
        { periodLabel: "2023", primaryMarketUsd: 1_690_000_000, comparisonMarketUsd: 1_140_000_000 },
        { periodLabel: "2024", primaryMarketUsd: 1_840_000_000, comparisonMarketUsd: 1_210_000_000 },
      ],
      marketAccessNotes: [
        "GCC Common External Tariff baseline is 5.0% for general industrial valves (subject to HS 8-digit verification).",
        "Technical conformity & pressure-testing certificates (API 600 / EN 10204) are commonly requested by MENA EPC buyers.",
      ],
      sourceProvider: "UN Comtrade & WITS Curated Sample",
      sourceUrl: "https://comtradeplus.un.org/",
      reportingPeriod: query.reportingPeriod,
      retrievedAtIso: "2026-12-23T06:00:00Z",
      dataMode: "SIMULATED",
      limitations: [
        "Simulated sample figures for demonstration; not sourced historical customs observations.",
        "Indicative tariff percentages are sample references, not a definitive customs assessment.",
      ],
      missingDataIndicators: [
        "US subheading-level MFN tariff omitted pending 10-digit HS selection.",
      ],
    };
  }

  return {
    query,
    classificationSummary: `${query.productOrCategory} (${query.hsCodeCandidate || "HS 6109 sample"}) • ${query.tradeDirection.toUpperCase()} from ${query.originCountryCode}`,
    primaryMarketName: "United States",
    comparisonMarketName: "Germany",
    rankedMarkets: [
      {
        rank: 1,
        countryCode: "US",
        countryName: "United States",
        tradeValueUsd: 9_820_000_000,
        currency: "USD",
        annualGrowthPct: 6.4,
        fiveYearCagrPct: 6.1,
        marketSharePct: 38.2,
        hhiConcentration: 0.15,
        indicativeTariffPct: 16.5,
        opportunityBand: "High",
      },
      {
        rank: 2,
        countryCode: "DE",
        countryName: "Germany",
        tradeValueUsd: 4_210_000_000,
        currency: "USD",
        annualGrowthPct: 5.2,
        fiveYearCagrPct: 4.8,
        marketSharePct: 16.4,
        hhiConcentration: 0.12,
        indicativeTariffPct: 12.0,
        opportunityBand: "High",
      },
      {
        rank: 3,
        countryCode: "GB",
        countryName: "United Kingdom",
        tradeValueUsd: 2_760_000_000,
        currency: "USD",
        annualGrowthPct: 5.9,
        fiveYearCagrPct: 5.4,
        marketSharePct: 10.7,
        hhiConcentration: 0.13,
        indicativeTariffPct: 12.0,
        opportunityBand: "High",
      },
      {
        rank: 4,
        countryCode: "CA",
        countryName: "Canada",
        tradeValueUsd: 2_340_000_000,
        currency: "USD",
        annualGrowthPct: 4.7,
        fiveYearCagrPct: 5.0,
        marketSharePct: 9.1,
        hhiConcentration: 0.18,
        indicativeTariffPct: 16.0,
        opportunityBand: "Medium-High",
      },
      {
        rank: 5,
        countryCode: "AU",
        countryName: "Australia",
        tradeValueUsd: 1_680_000_000,
        currency: "USD",
        annualGrowthPct: 4.1,
        fiveYearCagrPct: 4.6,
        marketSharePct: 6.5,
        hhiConcentration: null,
        indicativeTariffPct: 10.0,
        opportunityBand: "Medium",
        dataNotes: "HHI concentration omitted due to incomplete partner split",
      },
    ],
    trendSeries: [
      { periodLabel: "2020", primaryMarketUsd: 7_740_000_000, comparisonMarketUsd: 3_490_000_000 },
      { periodLabel: "2021", primaryMarketUsd: 8_420_000_000, comparisonMarketUsd: 3_720_000_000 },
      { periodLabel: "2022", primaryMarketUsd: 8_910_000_000, comparisonMarketUsd: 3_880_000_000 },
      { periodLabel: "2023", primaryMarketUsd: 9_230_000_000, comparisonMarketUsd: 4_010_000_000 },
      { periodLabel: "2024", primaryMarketUsd: 9_820_000_000, comparisonMarketUsd: 4_210_000_000 },
    ],
    marketAccessNotes: [
      "EU TARIC & UK textile imports require accurate origin documentation and fiber composition labeling.",
      "Preferential tariff reductions may apply under bilateral agreements subject to Rules of Origin verification.",
    ],
    sourceProvider: "UN Comtrade & WITS Curated Sample",
    sourceUrl: "https://comtradeplus.un.org/",
    reportingPeriod: query.reportingPeriod,
    retrievedAtIso: "2026-12-23T06:00:00Z",
    dataMode: "SIMULATED",
    limitations: [
      "Simulated sample figures for demonstration; not sourced historical customs observations.",
      "Indicative tariff rates are sample reference figures, not a definitive customs assessment.",
    ],
    missingDataIndicators: [
      "Australia HHI concentration marked unavailable due to incomplete partner breakdown in sample snapshot.",
    ],
  };
}
