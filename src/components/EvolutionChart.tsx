"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import type { DailyExercisePoint } from "@/lib/metrics";

export type ChartMetricKey = "maxWeightKg" | "best1RM" | "totalVolumeKg";

const METRIC_LABELS: Record<ChartMetricKey, { label: string; unit: string }> = {
  maxWeightKg: { label: "Carga Máx", unit: "kg" },
  best1RM: { label: "1RM Est.", unit: "kg" },
  totalVolumeKg: { label: "Volume", unit: "kg" },
};

function shortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export function EvolutionChart({
  points,
  exerciseName,
}: {
  points: DailyExercisePoint[];
  exerciseName: string;
}) {
  const [metric, setMetric] = useState<ChartMetricKey>("maxWeightKg");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const meta = METRIC_LABELS[metric];

  if (points.length === 0) {
    return (
      <div className="bento-card p-6 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 glow-amber opacity-50" />
        <p className="relative text-sm font-medium text-zinc-200">
          Sem registros para {exerciseName} no período.
        </p>
        <p className="relative mt-1 text-xs text-zinc-500">
          Conclua séries na aba Treinar ou peça ao Instinct no WhatsApp para
          lançar na planilha.
        </p>
      </div>
    );
  }

  const values = points.map((p) => p[metric]);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const padding = Math.max(2, (maxVal - minVal) * 0.22);
  const yMin = Math.max(0, minVal - padding);
  const yMax = maxVal + padding;
  const ySpan = Math.max(1, yMax - yMin);

  const width = 340;
  const height = 185;
  const padLeft = 42;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (points.length - 1)) * plotW;
    const y = padTop + plotH - ((pt[metric] - yMin) / ySpan) * plotH;
    return { x, y, pt };
  });

  const linePath = coords
    .map(
      (c, idx) =>
        `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`
    )
    .join(" ");

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : "";

  const activeIdx =
    selectedIndex !== null && selectedIndex < points.length
      ? selectedIndex
      : points.length - 1;
  const activePoint = points[activeIdx];
  const firstVal = values[0];
  const lastVal = values[values.length - 1];
  const delta = Math.round((lastVal - firstVal) * 10) / 10;

  return (
    <div className="bento-card p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 glow-amber opacity-45"
      />

      {/* Metric Segmented Switcher */}
      <div className="relative mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-full border border-white/10 bg-black/45 p-0.5 text-[11px]">
          {(Object.keys(METRIC_LABELS) as ChartMetricKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setMetric(key)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                metric === key
                  ? "bg-white text-[#050507]"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {METRIC_LABELS[key].label}
            </button>
          ))}
        </div>

        {points.length >= 2 && (
          <span
            className={`font-telemetry rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              delta >= 0
                ? "border-[#d4ff33]/35 bg-[#d4ff33]/12 text-[#d4ff33]"
                : "border-red-500/35 bg-red-500/12 text-red-300"
            }`}
          >
            {delta >= 0 ? "+" : ""}
            {delta} {meta.unit}
          </span>
        )}
      </div>

      {/* Selected Point Readout */}
      <div className="relative mb-3 flex items-center justify-between rounded-2xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-xs">
        <div>
          <span className="text-zinc-400">
            {shortDate(activePoint.date)} · {activePoint.totalSets} séries (
            {activePoint.totalReps} reps)
          </span>
          {activePoint.sources.includes("instinct") && (
            <span className="ml-2 inline-flex items-center gap-0.5 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-300">
              <Sparkles className="h-2.5 w-2.5" />
              Instinct
            </span>
          )}
        </div>
        <span className="font-telemetry text-base font-semibold text-white">
          {activePoint[metric]} {meta.unit}
        </span>
      </div>

      {/* SVG Telemetry Chart with Ruler Ticks */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="relative w-full overflow-visible"
        role="img"
        aria-label={`Gráfico de evolução para ${exerciseName}`}
      >
        <defs>
          <linearGradient id="forjaTelemetryLine" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff8a3d" />
            <stop offset="100%" stopColor="#d4ff33" />
          </linearGradient>
          <linearGradient id="forjaTelemetryArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff8a3d" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ff8a3d" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Left vertical telemetry ruler ticks (inspired by Image 2) */}
        {Array.from({ length: 13 }, (_, idx) => {
          const y = padTop + (plotH * idx) / 12;
          const isMajor = idx % 3 === 0;
          return (
            <line
              key={idx}
              x1={padLeft - (isMajor ? 8 : 4)}
              y1={y}
              x2={padLeft - 1}
              y2={y}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth={isMajor ? 1.2 : 0.8}
            />
          );
        })}

        {/* Horizontal dashed grid lines */}
        {[0, 0.5, 1].map((t, i) => {
          const y = padTop + plotH * (1 - t);
          const val = Math.round(yMin + ySpan * t);
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="3 4"
              />
              <text
                x={padLeft - 11}
                y={y + 3}
                textAnchor="end"
                className="fill-zinc-500 text-[10px] tabular-nums"
              >
                {val}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#forjaTelemetryArea)" />}

        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="url(#forjaTelemetryLine)"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Active vertical indicator line */}
        <line
          x1={coords[activeIdx].x}
          y1={padTop}
          x2={coords[activeIdx].x}
          y2={padTop + plotH}
          stroke="rgba(255,255,255,0.18)"
          strokeDasharray="2 3"
        />

        {/* Interactive Points */}
        {coords.map(({ x, y, pt }, idx) => {
          const isInstinct = pt.sources.includes("instinct");
          const isSelected = idx === activeIdx;
          return (
            <g
              key={pt.date}
              className="cursor-pointer"
              onClick={() => setSelectedIndex(idx)}
            >
              <circle cx={x} cy={y} r={14} fill="transparent" />
              <circle
                cx={x}
                cy={y}
                r={isSelected ? 5.5 : 4}
                fill={isInstinct ? "#38bdf8" : "#d4ff33"}
                stroke="#050507"
                strokeWidth="2"
              />
              {(idx === 0 ||
                idx === coords.length - 1 ||
                idx === activeIdx) && (
                <text
                  x={x}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-zinc-400 text-[10px] tabular-nums"
                >
                  {shortDate(pt.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
