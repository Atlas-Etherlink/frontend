"use client";

import React, { useMemo, useState } from "react";
import { formatApy, formatPillUsd } from "@/lib/utils/formatters";
import type { VaultAnalyticsPoint } from "../../api/get-vaults";

type Metric = "apy" | "tvl";
type RangeKey = "7d" | "30d" | "90d";

const RANGE_SECONDS: Record<RangeKey, number> = {
  "7d": 7 * 86400,
  "30d": 30 * 86400,
  "90d": 90 * 86400,
};

const RANGE_LABEL: Record<RangeKey, string> = {
  "7d": "7D",
  "30d": "1M",
  "90d": "3M",
};

function formatDateLabel(tsSec: number): string {
  return new Date(tsSec * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatMetricValue(metric: Metric, value: number): string {
  return metric === "apy" ? formatApy(value) : formatPillUsd(value);
}

interface VaultPerformanceChartProps {
  apyHistory: VaultAnalyticsPoint[];
  tvlHistory: VaultAnalyticsPoint[];
  isLoading?: boolean;
}

export function VaultPerformanceChart({
  apyHistory,
  tvlHistory,
  isLoading = false,
}: VaultPerformanceChartProps) {
  const [metric, setMetric] = useState<Metric>("apy");
  const [range, setRange] = useState<RangeKey>("30d");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const rawPoints = metric === "apy" ? apyHistory : tvlHistory;
  const points = useMemo(() => {
    if (rawPoints.length === 0) return [];
    const latestTs = rawPoints[rawPoints.length - 1]!.t;
    const cutoff = latestTs - RANGE_SECONDS[range];
    const filtered = rawPoints.filter((p) => p.t >= cutoff);
    return filtered.length >= 2 ? filtered : rawPoints.slice(-Math.min(rawPoints.length, 30));
  }, [rawPoints, range]);

  const width = 680;
  const height = 190;
  const padX = 8;
  const padTop = 16;
  const padBottom = 24;

  const { pathLine, pathArea, coords, minVal, maxVal } = useMemo(() => {
    if (points.length < 2) {
      return { pathLine: "", pathArea: "", coords: [] as Array<{ x: number; y: number }>, minVal: 0, maxVal: 0 };
    }
    const vals = points.map((p) => p.v);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || Math.max(Math.abs(max) * 0.1, 0.0001);
    const yMin = Math.max(0, min - span * 0.12);
    const yMax = max + span * 0.12;
    const ySpan = yMax - yMin || 1;
    const innerW = width - padX * 2;
    const innerH = height - padTop - padBottom;

    const mapped = points.map((p, i) => ({
      x: padX + (i / (points.length - 1)) * innerW,
      y: padTop + (1 - (p.v - yMin) / ySpan) * innerH,
    }));

    const line = mapped
      .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(" ");
    const baseY = height - padBottom;
    const area = `${line} L${mapped[mapped.length - 1]!.x.toFixed(1)},${baseY} L${mapped[0]!.x.toFixed(1)},${baseY} Z`;

    return { pathLine: line, pathArea: area, coords: mapped, minVal: min, maxVal: max };
  }, [points]);

  const activeIdx = hoverIdx !== null && points[hoverIdx] ? hoverIdx : points.length - 1;
  const activePoint = activeIdx >= 0 ? points[activeIdx] : undefined;
  const activeCoord = activeIdx >= 0 ? coords[activeIdx] : undefined;

  return (
    <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center rounded-md border border-border bg-surface-muted/60 p-0.5">
            {(
              [
                ["apy", "APY"],
                ["tvl", "Total Deposits"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMetric(key);
                  setHoverIdx(null);
                }}
                className={`h-7 rounded px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  metric === key
                    ? "bg-surface text-primary shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-secondary hover:text-primary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {activePoint && (
            <div className="mt-2.5 flex items-baseline gap-2.5">
              <span className="text-2xl font-semibold tracking-tight text-primary tabular-nums">
                {formatMetricValue(metric, activePoint.v)}
              </span>
              <span className="text-xs text-secondary tabular-nums">
                {formatDateLabel(activePoint.t)}
              </span>
            </div>
          )}
        </div>

        <div className="inline-flex items-center rounded-md border border-border bg-surface-muted/60 p-0.5">
          {(["7d", "30d", "90d"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setRange(key);
                setHoverIdx(null);
              }}
              className={`h-7 rounded px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                range === key
                  ? "bg-surface text-primary shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-secondary hover:text-primary"
              }`}
            >
              {RANGE_LABEL[key]}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="h-[190px] animate-pulse rounded-lg bg-surface-muted/60" />
      ) : points.length < 2 ? (
        <div className="flex h-[160px] items-center justify-center rounded-lg border border-dashed border-border text-sm text-secondary">
          Historical data unavailable
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[190px] w-full overflow-visible"
            onMouseLeave={() => setHoverIdx(null)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const idx = Math.round(relX * (points.length - 1));
              setHoverIdx(idx);
            }}
            role="img"
            aria-label={`${metric === "apy" ? "APY" : "Total deposits"} history chart`}
          >
            <defs>
              <linearGradient id={`atlas-grad-${metric}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2470FF" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#2470FF" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Baseline */}
            <line
              x1={padX}
              x2={width - padX}
              y1={height - padBottom}
              y2={height - padBottom}
              stroke="currentColor"
              className="text-border-subtle"
              strokeWidth="1"
            />

            <path d={pathArea} fill={`url(#atlas-grad-${metric})`} />
            <path d={pathLine} fill="none" stroke="#2470FF" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

            {activeCoord && (
              <>
                <line
                  x1={activeCoord.x}
                  x2={activeCoord.x}
                  y1={padTop}
                  y2={height - padBottom}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle cx={activeCoord.x} cy={activeCoord.y} r="4.5" fill="#2470FF" stroke="#FFFFFF" strokeWidth="2" />
              </>
            )}

            <text x={padX} y={height - 4} fontSize="10" fill="#64748B">
              {formatDateLabel(points[0]!.t)}
            </text>
            <text x={width / 2} y={height - 4} fontSize="10" textAnchor="middle" fill="#64748B">
              {formatDateLabel(points[Math.floor(points.length / 2)]!.t)}
            </text>
            <text x={width - padX} y={height - 4} fontSize="10" textAnchor="end" fill="#64748B">
              {formatDateLabel(points[points.length - 1]!.t)}
            </text>
          </svg>
          <div className="mt-1 flex justify-between text-[11px] text-secondary tabular-nums">
            <span>Low: {formatMetricValue(metric, minVal)}</span>
            <span>High: {formatMetricValue(metric, maxVal)}</span>
          </div>
        </div>
      )}
    </section>
  );
}
