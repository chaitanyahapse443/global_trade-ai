import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type {
  DataProvenance,
  MarketTrendSeriesPoint,
} from "@/lib/types/platform";

interface MarketTrendChartProps {
  series: MarketTrendSeriesPoint[];
  primaryMarketName: string;
  comparisonMarketName?: string;
  dataMode: DataProvenance;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 240;
const PAD = { top: 16, right: 16, bottom: 32, left: 56 };

function formatBillionsCompact(value: number): string {
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(0)}M`;
  return `$${value}`;
}

export function MarketTrendChart({
  series,
  primaryMarketName,
  comparisonMarketName,
  dataMode,
}: MarketTrendChartProps) {
  if (series.length === 0) {
    return (
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-slate-900">
            Historical trade trend
          </h2>
          <Badge variant="neutral">{dataMode}</Badge>
        </CardHeader>
        <CardContent>
          <p className="py-10 text-center text-sm text-[#64748B]">
            No historical series available for the selected parameters.
          </p>
        </CardContent>
      </Card>
    );
  }

  const allValues = series.flatMap((d) =>
    d.comparisonMarketUsd !== undefined
      ? [d.primaryMarketUsd, d.comparisonMarketUsd]
      : [d.primaryMarketUsd],
  );
  const rawMax = Math.max(1_000_000_000, ...allValues);
  const yMax = Math.ceil(rawMax / 1_000_000_000) * 1_000_000_000;
  const plotW = CHART_WIDTH - PAD.left - PAD.right;
  const plotH = CHART_HEIGHT - PAD.top - PAD.bottom;

  const toX = (index: number) =>
    PAD.left +
    (series.length === 1 ? plotW / 2 : (index / (series.length - 1)) * plotW);
  const toY = (val: number) => PAD.top + plotH - (val / yMax) * plotH;

  const primaryPoints = series.map((d, i) => `${toX(i)},${toY(d.primaryMarketUsd)}`);
  const comparisonPoints = series
    .filter((d) => d.comparisonMarketUsd !== undefined)
    .map((d, i) => `${toX(i)},${toY(d.comparisonMarketUsd ?? 0)}`);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(yMax * r));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {dataMode === "SIMULATED"
              ? "Simulated market comparison"
              : "Historical market comparison"}
          </h2>
          <Badge variant="neutral">{dataMode}</Badge>
        </div>
        <span className="text-xs text-[#64748B]">Annual merchandise value</span>
      </CardHeader>

      <CardContent>
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label={`Historical trade trend for ${primaryMarketName}`}
          className="h-auto w-full overflow-visible"
        >
          {yTicks.map((tick) => {
            const y = toY(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  y1={y}
                  x2={CHART_WIDTH - PAD.right}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={PAD.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748B"
                >
                  {formatBillionsCompact(tick)}
                </text>
              </g>
            );
          })}

          {series.map((pt, idx) => (
            <text
              key={pt.periodLabel}
              x={toX(idx)}
              y={CHART_HEIGHT - 8}
              textAnchor="middle"
              fontSize="11"
              fill="#64748B"
            >
              {pt.periodLabel}
            </text>
          ))}

          {comparisonPoints.length > 0 && (
            <polyline
              fill="none"
              stroke="#087F83"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={comparisonPoints.join(" ")}
            />
          )}

          <polyline
            fill="none"
            stroke="#2563EB"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={primaryPoints.join(" ")}
          />

          {series.map((pt, idx) => (
            <g key={pt.periodLabel}>
              {pt.comparisonMarketUsd !== undefined && (
                <circle
                  cx={toX(idx)}
                  cy={toY(pt.comparisonMarketUsd)}
                  r="3.25"
                  fill="#087F83"
                />
              )}
              <circle
                cx={toX(idx)}
                cy={toY(pt.primaryMarketUsd)}
                r="3.5"
                fill="#2563EB"
              />
            </g>
          ))}
        </svg>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-6 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
            <span>{primaryMarketName}</span>
          </div>
          {comparisonMarketName && (
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#087F83]" />
              <span>{comparisonMarketName}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
