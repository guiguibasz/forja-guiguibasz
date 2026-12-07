"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Award,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { BASE_EXERCISES } from "@/data/exercises";
import {
  computeAllExercisePRs,
  computeExerciseHistory,
  computeSummaryStats,
  getLocalDateStr,
} from "@/lib/metrics";
import { EvolutionChart } from "@/components/EvolutionChart";

export default function EvolucaoPage() {
  const { state, activePlan, addBodyMetric, removeSetLog } = useWorkoutStore();

  const stats = useMemo(
    () => computeSummaryStats(state.logs, state.plans),
    [state.logs, state.plans]
  );

  const prs = useMemo(
    () => computeAllExercisePRs(state.logs, state.customExercises),
    [state.logs, state.customExercises]
  );

  // Build dropdown options prioritizing exercises with logs, then active plan exercises
  const exerciseOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const pr of prs) {
      map.set(pr.exerciseId, pr.exerciseName);
    }
    for (const day of activePlan.days) {
      for (const ex of day.exercises) {
        if (!map.has(ex.exerciseId)) {
          map.set(ex.exerciseId, ex.name);
        }
      }
    }
    for (const ex of BASE_EXERCISES) {
      if (!map.has(ex.id)) {
        map.set(ex.id, ex.name);
      }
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
        state.logs,
        currentExerciseId,
        state.customExercises
      ),
    [state.logs, currentExerciseId, state.customExercises]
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
    () => [...state.logs].reverse().slice(0, 15),
    [state.logs]
  );

  const maxMuscleSets = Math.max(
    1,
    ...stats.setsByMuscle.map((m) => m.sets)
  );

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            Treinos (7 dias)
          </div>
          <div className="mt-1 text-2xl font-bold text-white">
            {stats.sessionsLast7Days}
          </div>
          <p className="text-[11px] text-zinc-500">
            {stats.totalSessions} sessões no total
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
            Volume Semanal
          </div>
          <div className="mt-1 text-2xl font-bold text-white">
            {stats.weekVolumeKg.toLocaleString("pt-BR")}
            <span className="ml-1 text-xs font-medium text-zinc-400">kg</span>
          </div>
          <p className="text-[11px] text-zinc-500">
            {stats.instinctSetsCount} séries via Instinct
          </p>
        </div>
      </section>

      {/* Exercise Progression Chart */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
            Evolução por Exercício
          </h2>
        </div>

        <select
          value={currentExerciseId}
          onChange={(e) => setSelectedExerciseId(e.target.value)}
          aria-label="Selecionar exercício para gráfico"
          className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm font-semibold text-white focus:border-emerald-500 focus:outline-none"
        >
          {exerciseOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.name}
            </option>
          ))}
        </select>

        <EvolutionChart
          points={chartPoints}
          exerciseName={currentExerciseName}
        />
      </section>

      {/* Personal Records */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
        <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-white">
          <Award className="h-4 w-4 text-amber-400" />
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
                className="flex w-full items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3 py-2.5 text-left hover:border-zinc-700"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {pr.exerciseName}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {pr.totalSets} séries registradas · {pr.maxWeightDate}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-emerald-400">
                    {pr.maxWeightKg} kg
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    1RM est. {pr.best1RM}kg
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Muscle Distribution (30d) */}
      {stats.setsByMuscle.length > 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
          <h2 className="mb-3 text-sm font-bold text-white">
            Séries por Grupo Muscular (30 dias)
          </h2>
          <div className="space-y-2.5">
            {stats.setsByMuscle.map((item) => (
              <div key={item.muscle} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-zinc-300">
                    {item.muscle}
                  </span>
                  <span className="text-zinc-400">{item.sets} séries</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-emerald-500"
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
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
        <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-white">
          <Scale className="h-4 w-4 text-sky-400" />
          Peso Corporal & Medidas
        </h2>

        <form onSubmit={handleSaveMetric} className="flex gap-2">
          <input
            type="text"
            inputMode="decimal"
            value={bodyWeightInput}
            onChange={(e) => setBodyWeightInput(e.target.value)}
            placeholder="Peso (kg)"
            className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="text"
            inputMode="decimal"
            value={waistInput}
            onChange={(e) => setWaistInput(e.target.value)}
            placeholder="Cintura (cm)"
            className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Registrar medida"
            className="flex min-h-[42px] shrink-0 items-center justify-center rounded-xl bg-emerald-500 px-3 text-zinc-950 active:scale-95"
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
                  className="flex items-center justify-between rounded-xl bg-zinc-950/70 px-3 py-2 text-xs"
                >
                  <span className="text-zinc-400">{m.date}</span>
                  <span className="font-semibold text-zinc-200">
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
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
          <h2 className="mb-3 text-sm font-bold text-white">
            Últimas Séries Registradas
          </h2>
          <div className="space-y-1.5">
            {recentLogs.map((log) => (
              <div
                key={log.logId}
                className="flex items-center justify-between gap-2 rounded-xl bg-zinc-950/70 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-semibold text-zinc-200">
                      {log.exerciseName}
                    </span>
                    {log.source === "instinct" && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                        <Sparkles className="h-2.5 w-2.5" />
                        Instinct
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    {log.date} · Série {log.setNumber}: {log.weightKg}kg ×{" "}
                    {log.reps}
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
