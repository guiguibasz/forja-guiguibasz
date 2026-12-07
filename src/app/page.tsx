"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Flame,
  Sparkles,
  Timer,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { getLocalDateStr } from "@/lib/metrics";
import { ExerciseLoggerCard } from "@/components/ExerciseLoggerCard";
import { ExerciseGuideModal } from "@/components/ExerciseGuideModal";
import type { PlanExercise } from "@/types/workout";

export default function TrainPage() {
  const {
    state,
    hydrated,
    activePlan,
    activeDayId,
    setActiveDay,
    updateSyncConfig,
    remoteConfigured,
    syncNow,
    isSyncing,
  } = useWorkoutStore();

  const [guideExercise, setGuideExercise] = useState<PlanExercise | null>(null);
  const today = getLocalDateStr();

  const activeDay = useMemo(() => {
    return (
      activePlan.days.find((d) => d.id === activeDayId) ?? activePlan.days[0]
    );
  }, [activePlan, activeDayId]);

  const todayLogs = useMemo(
    () => state.logs.filter((l) => l.date === today && l.status === "done"),
    [state.logs, today]
  );

  const todayTargetSets = useMemo(
    () =>
      activeDay?.exercises.reduce((sum, ex) => sum + ex.targetSets, 0) ?? 0,
    [activeDay]
  );

  const todayDayDoneCount = useMemo(() => {
    if (!activeDay) return 0;
    const dayExerciseIds = new Set(
      activeDay.exercises.map((e) => e.exerciseId)
    );
    return todayLogs.filter((l) => dayExerciseIds.has(l.exerciseId)).length;
  }, [activeDay, todayLogs]);

  const todayVolumeKg = useMemo(
    () =>
      Math.round(
        todayLogs.reduce((acc, l) => acc + l.weightKg * l.reps, 0)
      ),
    [todayLogs]
  );

  const progressPct =
    todayTargetSets > 0
      ? Math.min(100, Math.round((todayDayDoneCount / todayTargetSets) * 100))
      : 0;

  if (!hydrated) {
    return (
      <div className="space-y-3">
        <div className="h-28 animate-pulse rounded-2xl bg-zinc-900" />
        <div className="h-56 animate-pulse rounded-2xl bg-zinc-900" />
        <div className="h-56 animate-pulse rounded-2xl bg-zinc-900" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Active Plan & Day Selector */}
      <div className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-900 to-emerald-950/30 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              <span>Ficha Ativa</span>
              {activePlan.source === "starter" && (
                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                  Genérica
                </span>
              )}
            </div>
            <h2 className="mt-0.5 truncate text-lg font-bold text-white">
              {activePlan.name}
            </h2>
          </div>

          <Link
            href="/fichas"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-zinc-700/80 bg-zinc-950/60 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-600"
          >
            Trocar
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Workout Day Pills */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {activePlan.days.map((day) => {
            const selected = day.id === activeDay?.id;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => setActiveDay(activePlan.id, day.id)}
                className={`min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                  selected
                    ? "border-emerald-500/60 bg-emerald-500 text-zinc-950"
                    : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {day.name.split("·")[0].trim()}
              </button>
            );
          })}
        </div>

        {/* Daily Progress Bar */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-300">
              {activeDay?.name}
            </span>
            <span className="font-semibold text-emerald-400">
              {todayDayDoneCount}/{todayTargetSets} séries ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Quick Controls Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3 text-xs">
          <button
            type="button"
            onClick={() =>
              updateSyncConfig({
                autoRestTimer: state.syncConfig.autoRestTimer === false,
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition ${
              state.syncConfig.autoRestTimer !== false
                ? "bg-amber-500/15 text-amber-300"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            Timer automático:{" "}
            {state.syncConfig.autoRestTimer !== false ? "ON" : "OFF"}
          </button>

          <div className="flex items-center gap-3 text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              {todayVolumeKg.toLocaleString("pt-BR")} kg hoje
            </span>
          </div>
        </div>
      </div>

      {/* Instinct Quick Banner */}
      {remoteConfigured ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-sky-500/20 bg-sky-950/20 px-3.5 py-2.5 text-xs text-sky-200">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-sky-400" />
            <span>
              Mandou séries pro <strong>Instinct</strong> no WhatsApp?
            </span>
          </div>
          <button
            type="button"
            onClick={() => syncNow()}
            disabled={isSyncing}
            className="shrink-0 rounded-lg bg-sky-500/20 px-2.5 py-1 font-semibold text-sky-300 active:scale-95"
          >
            {isSyncing ? "Puxando..." : "Atualizar"}
          </button>
        </div>
      ) : (
        <Link
          href="/conectar"
          className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 px-3.5 py-2.5 text-xs text-zinc-300 hover:border-zinc-700"
        >
          <span className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
            Conectar Google Sheets + Instinct (grátis em 2 min)
          </span>
          <ChevronRight className="h-4 w-4 text-zinc-500" />
        </Link>
      )}

      {/* Exercise Logger Cards */}
      {activeDay && activeDay.exercises.length > 0 ? (
        <div className="space-y-3">
          {activeDay.exercises.map((ex, idx) => (
            <ExerciseLoggerCard
              key={`${activeDay.id}-${ex.exerciseId}-${idx}`}
              planId={activePlan.id}
              dayName={activeDay.name}
              exercise={ex}
              onOpenGuide={setGuideExercise}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-center text-sm text-zinc-400">
          Nenhum exercício neste treino. Edite ou importe uma ficha na aba{" "}
          <Link href="/fichas" className="text-emerald-400 underline">
            Fichas
          </Link>
          .
        </div>
      )}

      {/* Today's Completed Banner */}
      {progressPct === 100 && todayTargetSets > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
          <div>
            <p className="font-bold">Treino concluído!</p>
            <p className="text-xs text-emerald-300/80">
              Todas as séries do dia foram salvas localmente
              {remoteConfigured ? " e sincronizadas com sua planilha." : "."}
            </p>
          </div>
        </div>
      )}

      <ExerciseGuideModal
        exercise={guideExercise}
        onClose={() => setGuideExercise(null)}
      />
    </div>
  );
}
