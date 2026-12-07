"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import type { DailyExercisePoint } from "@/lib/metrics";

export type ChartMetricKey = "maxWeightKg" | "best1RM" | "totalVolumeKg";

const METRIC_LABELS: Record<ChartMetricKey, { label: string; unit: string }> = {
  maxWeightKg: { label: "Carga Máx", unit: "kg" },
  best1RM: { label: "1RM Estimado", unit: "kg" },
  totalVolumeKg: { label: "Volume Total", unit: "kg" },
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
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center">
        <p className="text-sm font-medium text-zinc-300">
          Sem séries registradas para {exerciseName} ainda.
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Complete uma série na aba Treinar ou peça pro Instinct registrar na
          planilha para o gráfico aparecer aqui.
        </p>
      </div>
    );
  }

  const values = points.map((p) => p[metric]);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const padding = Math.max(2, (maxVal - minVal) * 0.2);
  const yMin = Math.max(0, minVal - padding);
  const yMax = maxVal + padding;
  const ySpan = Math.max(1, yMax - yMin);

  const width = 340;
  const height = 170;
  const padLeft = 38;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 26;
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
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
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
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
      {/* Metric Toggle */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-xl border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
          {(Object.keys(METRIC_LABELS) as ChartMetricKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setMetric(key)}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                metric === key
                  ? "bg-emerald-500 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {METRIC_LABELS[key].label}
            </button>
          ))}
        </div>

        {points.length >= 2 && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              delta >= 0
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-red-500/15 text-red-300"
            }`}
          >
            {delta >= 0 ? "+" : ""}
            {delta} {meta.unit}
          </span>
        )}
      </div>

      {/* Selected Point Readout */}
      <div className="mb-2 flex items-center justify-between rounded-xl bg-zinc-950/70 px-3 py-2 text-xs">
        <div>
          <span className="text-zinc-400">
            {shortDate(activePoint.date)} · {activePoint.totalSets} séries (
            {activePoint.totalReps} reps)
          </span>
          {activePoint.sources.includes("instinct") && (
            <span className="ml-2 inline-flex items-center gap-0.5 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
              <Sparkles className="h-2.5 w-2.5" />
              Instinct
            </span>
          )}
        </div>
        <span className="text-sm font-bold text-white">
          {activePoint[metric]} {meta.unit}
        </span>
      </div>

      {/* SVG Line Chart */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label={`Gráfico de evolução para ${exerciseName}`}
      >
        <defs>
          <linearGradient id="forjaChartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal Grid Lines */}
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
                stroke="#27272a"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-zinc-500 text-[10px]"
              >
                {val}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#forjaChartGrad)" />}

        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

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
                fill={isInstinct ? "#38bdf8" : "#10b981"}
                stroke="#09090b"
                strokeWidth="2"
              />
              {(idx === 0 ||
                idx === coords.length - 1 ||
                idx === activeIdx) && (
                <text
                  x={x}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-zinc-400 text-[10px]"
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
