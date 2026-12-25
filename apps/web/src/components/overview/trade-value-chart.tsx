import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { DataProvenance, TradeTrendPoint } from "@/lib/types/platform";

interface TradeValueChartProps {
  series: TradeTrendPoint[];
  provenance: DataProvenance;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 240;
const PAD = { top: 16, right: 16, bottom: 32, left: 52 };

function formatUsdCompact(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${Math.round(value / 1_000)}K`;
  return `$${value}`;
}

export function TradeValueChart({ series, provenance }: TradeValueChartProps) {
  if (series.length === 0) {
    return (
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-slate-900">
            Trade value trend
          </h2>
          <Badge variant="neutral">{provenance}</Badge>
        </CardHeader>
        <CardContent>
          <p className="py-12 text-center text-sm text-[#64748B]">
            No trend observations available for this period.
          </p>
        </CardContent>
      </Card>
    );
  }

  const maxVal = Math.max(
    1_000_000,
    ...series.flatMap((d) => [d.currentPeriodUsd, d.priorPeriodUsd]),
  );
  const yMax = Math.ceil(maxVal / 200_000) * 200_000;
  const plotW = CHART_WIDTH - PAD.left - PAD.right;
  const plotH = CHART_HEIGHT - PAD.top - PAD.bottom;

  const toX = (index: number) =>
    PAD.left +
    (series.length === 1 ? plotW / 2 : (index / (series.length - 1)) * plotW);
  const toY = (val: number) => PAD.top + plotH - (val / yMax) * plotH;

  const currentPoints = series.map((d, i) => `${toX(i)},${toY(d.currentPeriodUsd)}`);
  const priorPoints = series.map((d, i) => `${toX(i)},${toY(d.priorPeriodUsd)}`);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(yMax * ratio));

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold text-slate-900">
            Trade value trend
          </h2>
          <Badge variant="neutral">{provenance}</Badge>
        </div>
        <span className="text-xs text-[#64748B]">Sample 30-day series</span>
      </CardHeader>

      <CardContent className="flex-1">
        <div className="w-full">
          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            role="img"
            aria-label="Trade value trend comparing current period against prior period"
            className="h-auto w-full overflow-visible"
          >
            {/* Horizontal grid lines and Y labels */}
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
                    {formatUsdCompact(tick)}
                  </text>
                </g>
              );
            })}

            {/* X-axis labels (every 2nd point for clean spacing) */}
            {series.map((point, index) => {
              if (index % 2 !== 0 && index !== series.length - 1) return null;
              return (
                <text
                  key={point.dateLabel}
                  x={toX(index)}
                  y={CHART_HEIGHT - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#64748B"
                >
                  {point.dateLabel}
                </text>
              );
            })}

            {/* Prior period line */}
            <polyline
              fill="none"
              stroke="#087F83"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={priorPoints.join(" ")}
            />

            {/* Current period line */}
            <polyline
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={currentPoints.join(" ")}
            />

            {/* Data points */}
            {series.map((point, index) => (
              <g key={point.dateLabel}>
                <circle
                  cx={toX(index)}
                  cy={toY(point.priorPeriodUsd)}
                  r="3"
                  fill="#087F83"
                />
                <circle
                  cx={toX(index)}
                  cy={toY(point.currentPeriodUsd)}
                  r="3.25"
                  fill="#2563EB"
                />
              </g>
            ))}
          </svg>
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-6 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
            <span>Trade value (current period)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#087F83]" />
            <span>Trade value (prior period)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
