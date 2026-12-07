"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Flame,
  Plus,
  RefreshCw,
  Sparkles,
  Timer,
  TrendingUp,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { computeSummaryStats, getLocalDateStr } from "@/lib/metrics";
import { ExerciseLoggerCard } from "@/components/ExerciseLoggerCard";
import { ExerciseGuideModal } from "@/components/ExerciseGuideModal";
import { MiniRingProgress, TickArcGauge } from "@/components/RadialGauge";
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

  const stats = useMemo(
    () => computeSummaryStats(state.logs, state.plans),
    [state.logs, state.plans]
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
      Math.round(todayLogs.reduce((acc, l) => acc + l.weightKg * l.reps, 0)),
    [todayLogs]
  );

  const progressPct =
    todayTargetSets > 0
      ? Math.min(100, Math.round((todayDayDoneCount / todayTargetSets) * 100))
      : 0;

  if (!hydrated) {
    return (
      <div className="space-y-3">
        <div className="h-64 animate-pulse rounded-[28px] bg-white/[0.04]" />
        <div className="h-24 animate-pulse rounded-[24px] bg-white/[0.04]" />
        <div className="h-52 animate-pulse rounded-[28px] bg-white/[0.04]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Editorial Hero Title + Circular Quick Action (Image 1 inspired) */}
      <div className="flex items-end justify-between gap-3 px-0.5 pt-1">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-zinc-400">
            {activePlan.name}
          </p>
          <h1 className="mt-0.5 text-[28px] font-medium leading-[1.1] tracking-tight text-white">
            Pronto para{" "}
            <span className="font-editorial text-[34px] italic font-normal text-zinc-100">
              subir a carga.
            </span>
          </h1>
        </div>

        <Link
          href="/fichas"
          aria-label="Importar ou trocar ficha"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.09] text-white ring-1 ring-white/15 backdrop-blur-md transition hover:bg-white/15 active:scale-95"
        >
          <Plus className="h-5 w-5" />
        </Link>
      </div>

      {/* Segmented Workout Day Selector (Image 2 inspired) */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto py-0.5">
        {activePlan.days.map((day) => {
          const selected = day.id === activeDay?.id;
          return (
            <button
              key={day.id}
              type="button"
              onClick={() => setActiveDay(activePlan.id, day.id)}
              className={`min-h-[38px] shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold tracking-tight transition active:scale-95 ${
                selected
                  ? "bg-white text-[#050507] shadow-md"
                  : "border border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
              }`}
            >
              {day.name.split("·")[0].trim()}
            </button>
          );
        })}
      </div>

      {/* Hero Biometric Tick-Arc Session Progress Card (Images 2 & 3 inspired) */}
      <section className="bento-card px-4 pb-4 pt-5">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            progressPct === 100 ? "glow-lime" : "glow-amber"
          }`}
        />

        <div className="relative flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-400">
            Progresso da Sessão
          </span>
          <button
            type="button"
            onClick={() =>
              updateSyncConfig({
                autoRestTimer: state.syncConfig.autoRestTimer === false,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-zinc-300"
          >
            <Timer
              className={`h-3 w-3 ${
                state.syncConfig.autoRestTimer !== false
                  ? "text-[#ff8a3d]"
                  : "text-zinc-500"
              }`}
            />
            Timer {state.syncConfig.autoRestTimer !== false ? "ON" : "OFF"}
          </button>
        </div>

        <div className="relative mt-2">
          <TickArcGauge
            value={todayDayDoneCount}
            max={Math.max(1, todayTargetSets)}
            displayValue={`${progressPct}%`}
            subtitle={`${todayDayDoneCount} de ${todayTargetSets} séries concluídas`}
            pillText={activeDay?.focus || activeDay?.name || "Treino do Dia"}
            accentColor={progressPct === 100 ? "#2ee59d" : "#ff8a3d"}
            secondaryColor="#d4ff33"
          />
        </div>
      </section>

      {/* Bento 3-Metric Strip with Circular Ring Badges (Image 1 Goal Crusher style) */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="bento-card-soft flex flex-col justify-between p-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              Hoje
            </p>
            <p className="font-telemetry mt-0.5 text-base font-semibold text-white">
              {todayVolumeKg > 0
                ? `${todayVolumeKg.toLocaleString("pt-BR")}kg`
                : "0 kg"}
            </p>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <MiniRingProgress
              value={Math.min(todayVolumeKg, 6000)}
              max={6000}
              size={34}
              strokeColor="#ff8a3d"
            >
              <Flame className="h-3.5 w-3.5 text-[#ff8a3d]" />
            </MiniRingProgress>
            <span className="text-[10px] text-zinc-500">Vol.</span>
          </div>
        </div>

        <div className="bento-card-soft flex flex-col justify-between p-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              Semana
            </p>
            <p className="font-telemetry mt-0.5 text-base font-semibold text-white">
              {stats.sessionsLast7Days} dias
            </p>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <MiniRingProgress
              value={stats.sessionsLast7Days}
              max={5}
              size={34}
              strokeColor="#d4ff33"
            >
              <TrendingUp className="h-3.5 w-3.5 text-[#d4ff33]" />
            </MiniRingProgress>
            <span className="text-[10px] text-zinc-500">Meta 5</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (remoteConfigured) syncNow();
          }}
          className="bento-card-soft flex flex-col justify-between p-3 text-left transition active:scale-95"
        >
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              Instinct
            </p>
            <p className="font-telemetry mt-0.5 text-base font-semibold text-white">
              {stats.instinctSetsCount}
            </p>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <MiniRingProgress
              value={stats.instinctSetsCount > 0 ? 1 : 0}
              max={1}
              size={34}
              strokeColor="#38bdf8"
            >
              {isSyncing ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-sky-400" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              )}
            </MiniRingProgress>
            <span className="text-[10px] text-zinc-400">
              {remoteConfigured ? "Puxar" : "Setup"}
            </span>
          </div>
        </button>
      </section>

      {/* Section Title */}
      <div className="flex items-center justify-between px-0.5 pt-1">
        <h2 className="text-sm font-semibold tracking-tight text-zinc-200">
          {activeDay?.name}
        </h2>
        <Link
          href="/conectar"
          className="text-xs font-medium text-zinc-400 hover:text-white"
        >
          {remoteConfigured ? "Via Sheets" : "Conectar Sheets"}
        </Link>
      </div>

      {/* Exercise Cards */}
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
        <div className="bento-card p-6 text-center text-sm text-zinc-400">
          Nenhum exercício neste treino. Importe ou edite na aba{" "}
          <Link href="/fichas" className="text-[#d4ff33] underline">
            Fichas
          </Link>
          .
        </div>
      )}

      {progressPct === 100 && todayTargetSets > 0 && (
        <div className="bento-card flex items-center gap-3 border-[#d4ff33]/35 p-4 text-sm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 glow-lime"
          />
          <CheckCircle2 className="relative h-6 w-6 shrink-0 text-[#d4ff33]" />
          <div className="relative">
            <p className="font-semibold text-white">Treino finalizado</p>
            <p className="text-xs text-zinc-300">
              Todas as séries salvas no iPhone
              {remoteConfigured ? " e sincronizadas com o Google Sheets." : "."}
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
