"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  Check,
  Copy,
  MoreVertical,
  Plus,
  Scale,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { BASE_EXERCISES } from "@/data/exercises";
import {
  computeAllExercisePRs,
  computeExerciseHistory,
  computeSummaryStats,
  getLocalDateStr,
} from "@/lib/metrics";
import { buildCoachContextReport } from "@/lib/coach-export";
import { EvolutionChart } from "@/components/EvolutionChart";
import { SpokeRingGauge, TickArcGauge } from "@/components/RadialGauge";

type TimeframeKey = "7d" | "30d" | "90d" | "all";

const TIMEFRAMES: { key: TimeframeKey; label: string; days: number | null }[] = [
  { key: "7d", label: "7 Dias", days: 7 },
  { key: "30d", label: "30 Dias", days: 30 },
  { key: "90d", label: "90 Dias", days: 90 },
  { key: "all", label: "Tudo", days: null },
];

export default function EvolucaoPage() {
  const { state, activePlan, addBodyMetric, removeSetLog } = useWorkoutStore();
  const [timeframe, setTimeframe] = useState<TimeframeKey>("all");
  const [copiedReport, setCopiedReport] = useState(false);

  const handleCopyReport = async () => {
    const report = buildCoachContextReport(state);
    await navigator.clipboard?.writeText(report);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  const filteredLogs = useMemo(() => {
    const tf = TIMEFRAMES.find((t) => t.key === timeframe);
    if (!tf?.days) return state.logs;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - (tf.days - 1));
    const cutoffStr = getLocalDateStr(cutoff);
    return state.logs.filter((l) => l.date >= cutoffStr);
  }, [state.logs, timeframe]);

  const stats = useMemo(
    () => computeSummaryStats(state.logs, state.plans),
    [state.logs, state.plans]
  );

  const prs = useMemo(
    () => computeAllExercisePRs(filteredLogs, state.customExercises),
    [filteredLogs, state.customExercises]
  );

  const exerciseOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const pr of prs) map.set(pr.exerciseId, pr.exerciseName);
    for (const day of activePlan.days) {
      for (const ex of day.exercises) {
        if (!map.has(ex.exerciseId)) map.set(ex.exerciseId, ex.name);
      }
    }
    for (const ex of BASE_EXERCISES) {
      if (!map.has(ex.id)) map.set(ex.id, ex.name);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [prs, activePlan]);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("");
  const currentExerciseId =
    selectedExerciseId &&
    exerciseOptions.some((o) => o.id === selectedExerciseId)
      ? selectedExerciseId
      : exerciseOptions[0]?.id ?? "supino-reto-barra";

  const currentExerciseName =
    exerciseOptions.find((o) => o.id === currentExerciseId)?.name ??
    "Exercício";

  const chartPoints = useMemo(
    () =>
      computeExerciseHistory(
        filteredLogs,
        currentExerciseId,
        state.customExercises
      ),
    [filteredLogs, currentExerciseId, state.customExercises]
  );

  const latestPoint = chartPoints[chartPoints.length - 1];
  const exerciseBest1RM = chartPoints.reduce(
    (m, p) => Math.max(m, p.best1RM),
    0
  );
  const exerciseBestWeight = chartPoints.reduce(
    (m, p) => Math.max(m, p.maxWeightKg),
    0
  );

  const [bodyWeightInput, setBodyWeightInput] = useState("");
  const [waistInput, setWaistInput] = useState("");

  const handleSaveMetric = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(bodyWeightInput.replace(",", "."));
    const waist = Number(waistInput.replace(",", "."));
    if (!w && !waist) return;
    addBodyMetric({
      date: getLocalDateStr(),
      weightKg: w > 0 ? w : undefined,
      waistCm: waist > 0 ? waist : undefined,
      source: "app",
    });
    setBodyWeightInput("");
    setWaistInput("");
  };

  const recentLogs = useMemo(
    () => [...filteredLogs].reverse().slice(0, 12),
    [filteredLogs]
  );

  const maxMuscleSets = Math.max(1, ...stats.setsByMuscle.map((m) => m.sets));
  const weeklyGoalPct = Math.min(
    100,
    Math.round((stats.sessionsLast7Days / 5) * 100)
  );

  return (
    <div className="space-y-4">
      {/* Page Editorial Title + Timeframe Pills (Image 2 style) */}
      <div className="px-0.5 pt-1">
        <div className="flex items-end justify-between gap-2">
          <h1 className="text-[26px] font-medium tracking-tight text-white">
            Sua{" "}
            <span className="font-editorial text-[32px] italic font-normal text-zinc-100">
              evolução.
            </span>
          </h1>
          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 text-[11px] font-semibold text-[#d4ff33] active:scale-95"
          >
            {copiedReport ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedReport ? "Copiado!" : "Exportar p/ Gem"}
          </button>
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-0.5">
          {TIMEFRAMES.map((tf) => {
            const active = timeframe === tf.key;
            return (
              <button
                key={tf.key}
                type="button"
                onClick={() => setTimeframe(tf.key)}
                className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition ${
                  active
                    ? "bg-white text-[#050507]"
                    : "border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tf.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Exercise Selector */}
      <select
        value={currentExerciseId}
        onChange={(e) => setSelectedExerciseId(e.target.value)}
        aria-label="Selecionar exercício para análise"
        className="min-h-[46px] w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 text-sm font-semibold text-white backdrop-blur-md focus:border-white/30 focus:outline-none"
      >
        {exerciseOptions.map((opt) => (
          <option key={opt.id} value={opt.id} className="bg-zinc-900">
            {opt.name}
          </option>
        ))}
      </select>

      {/* Hero Biometric Strength Dial (Image 3 Sleep Overview / Respiratory Rate inspired) */}
      <section className="bento-card px-4 pb-5 pt-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 glow-amber"
        />
        <div className="relative flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-300">
            Força Estimada · {currentExerciseName}
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-medium text-zinc-300">
            1RM Epley
          </span>
        </div>

        <div className="relative mt-2">
          <TickArcGauge
            value={latestPoint?.best1RM ?? 0}
            max={Math.max(exerciseBest1RM * 1.15, 100)}
            displayValue={
              exerciseBest1RM > 0 ? `${exerciseBest1RM}` : "—"
            }
            subtitle={
              exerciseBestWeight > 0
                ? `kg 1RM est. · Recorde real ${exerciseBestWeight}kg`
                : "Registre séries para calcular 1RM"
            }
            pillText={
              latestPoint
                ? `Última sessão: ${latestPoint.maxWeightKg}kg`
                : "Aguardando treino"
            }
            accentColor="#ff8a3d"
            secondaryColor="#d4ff33"
          />
        </div>
      </section>

      {/* Stepped / Telemetry Line Chart */}
      <EvolutionChart
        points={chartPoints}
        exerciseName={currentExerciseName}
      />

      {/* Fitness Level Spoke Ring + Split Biometric Sub-Cards (Image 3 Fitness Level style) */}
      <section className="bento-card p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 glow-emerald opacity-45"
        />
        <div className="relative flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-200">
            Consistência Semanal
          </h2>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-400">
            <MoreVertical className="h-3.5 w-3.5" />
          </span>
        </div>

        <div className="relative my-3">
          <SpokeRingGauge
            percent={weeklyGoalPct}
            centerValue={`${weeklyGoalPct}%`}
            centerLabel={`${stats.sessionsLast7Days}/5 treinos`}
            badgeText={
              weeklyGoalPct >= 80
                ? "Excelente"
                : weeklyGoalPct >= 40
                  ? "Em ritmo"
                  : "Começando"
            }
            leftLabel="0d"
            rightLabel="5d"
            accentColor="#ff8a3d"
          />
        </div>

        <div className="relative grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-white/[0.08] bg-black/45 p-3.5">
            <p className="font-telemetry text-2xl font-light text-white">
              {stats.weekVolumeKg > 0
                ? stats.weekVolumeKg.toLocaleString("pt-BR")
                : "0"}
            </p>
            <p className="mt-1 text-[11px] text-zinc-400">
              Volume 7d (kg)
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-black/45 p-3.5">
            <p className="font-telemetry text-2xl font-light text-white">
              {stats.instinctSetsCount}
            </p>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-sky-300">
              <Sparkles className="h-3 w-3" />
              Séries via Instinct
            </p>
          </div>
        </div>
      </section>

      {/* Personal Records */}
      <section className="bento-card p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Award className="h-4 w-4 text-[#d4ff33]" />
          Recordes Pessoais (PRs)
        </h2>

        {prs.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Seus recordes aparecerão aqui automaticamente conforme você
            registrar séries.
          </p>
        ) : (
          <div className="space-y-2">
            {prs.slice(0, 8).map((pr) => (
              <button
                key={pr.exerciseId}
                type="button"
                onClick={() => setSelectedExerciseId(pr.exerciseId)}
                className="flex w-full items-center justify-between rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5 text-left transition hover:bg-white/[0.06]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {pr.exerciseName}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {pr.totalSets} séries · {pr.maxWeightDate}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-telemetry text-sm font-semibold text-[#d4ff33]">
                    {pr.maxWeightKg} kg
                  </p>
                  <p className="font-telemetry text-[10px] text-zinc-500">
                    1RM {pr.best1RM}kg
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Muscle Distribution (30d) */}
      {stats.setsByMuscle.length > 0 && (
        <section className="bento-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Distribuição Muscular (30 dias)
          </h2>
          <div className="space-y-3">
            {stats.setsByMuscle.map((item) => (
              <div key={item.muscle} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-zinc-300">
                    {item.muscle}
                  </span>
                  <span className="font-telemetry text-zinc-400">
                    {item.sets} séries
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#ff8a3d] to-[#d4ff33]"
                    style={{
                      width: `${Math.round((item.sets / maxMuscleSets) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Body Weight & Waist Log */}
      <section className="bento-card p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Scale className="h-4 w-4 text-sky-400" />
          Peso & Medidas
        </h2>

        <form onSubmit={handleSaveMetric} className="flex gap-2">
          <input
            type="text"
            inputMode="decimal"
            value={bodyWeightInput}
            onChange={(e) => setBodyWeightInput(e.target.value)}
            placeholder="Peso (kg)"
            className="font-telemetry min-h-[42px] w-full rounded-2xl border border-white/10 bg-black/40 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
          />
          <input
            type="text"
            inputMode="decimal"
            value={waistInput}
            onChange={(e) => setWaistInput(e.target.value)}
            placeholder="Cintura (cm)"
            className="font-telemetry min-h-[42px] w-full rounded-2xl border border-white/10 bg-black/40 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Registrar medida"
            className="flex min-h-[42px] shrink-0 items-center justify-center rounded-2xl bg-white px-3.5 text-[#050507] active:scale-95"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>

        {state.metrics.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {[...state.metrics]
              .reverse()
              .slice(0, 5)
              .map((m) => (
                <div
                  key={m.entryId}
                  className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2 text-xs"
                >
                  <span className="font-telemetry text-zinc-400">{m.date}</span>
                  <span className="font-telemetry font-semibold text-zinc-200">
                    {m.weightKg ? `${m.weightKg} kg` : ""}
                    {m.weightKg && m.waistCm ? " · " : ""}
                    {m.waistCm ? `${m.waistCm} cm` : ""}
                  </span>
                </div>
              ))}
          </div>
        )}
      </section>

      {/* Recent Logs */}
      {recentLogs.length > 0 && (
        <section className="bento-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Histórico Recente
          </h2>
          <div className="space-y-1.5">
            {recentLogs.map((log) => (
              <div
                key={log.logId}
                className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-semibold text-zinc-200">
                      {log.exerciseName}
                    </span>
                    {log.source === "instinct" && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                        <Sparkles className="h-2.5 w-2.5" />
                        Instinct
                      </span>
                    )}
                  </div>
                  <p className="font-telemetry text-[11px] text-zinc-500">
                    {log.date} · S{log.setNumber}: {log.weightKg}kg × {log.reps}
                    {log.rpe ? ` · RPE ${log.rpe}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeSetLog(log.logId)}
                  aria-label="Apagar registro"
                  className="shrink-0 p-1.5 text-zinc-600 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
