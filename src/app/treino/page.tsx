"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  Timer,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { getLocalDateStr } from "@/lib/metrics";
import {
  estimateWorkoutMinutes,
  formatReadableDatePt,
  getScheduledDayForDate,
} from "@/lib/schedule";
import { ExerciseLoggerCard } from "@/components/ExerciseLoggerCard";
import { ExerciseGuideModal } from "@/components/ExerciseGuideModal";
import type { PlanExercise } from "@/types/workout";

function TreinoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    state,
    hydrated,
    activePlan,
    activeDayId,
    setActiveDay,
    updateSyncConfig,
    remoteConfigured,
  } = useWorkoutStore();

  const [guideExercise, setGuideExercise] = useState<PlanExercise | null>(null);

  const paramDate = searchParams.get("date");
  const targetDate =
    paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)
      ? paramDate
      : getLocalDateStr();

  const paramDay = searchParams.get("day");
  const scheduledForDate = useMemo(
    () => getScheduledDayForDate(activePlan, targetDate),
    [activePlan, targetDate]
  );

  const resolvedDay = useMemo(() => {
    if (paramDay) {
      const exact = activePlan.days.find((d) => d.id === paramDay);
      if (exact) return exact;
    }
    return (
      scheduledForDate ??
      activePlan.days.find((d) => d.id === activeDayId) ??
      activePlan.days[0]
    );
  }, [activePlan, paramDay, scheduledForDate, activeDayId]);

  useEffect(() => {
    if (resolvedDay && resolvedDay.id !== activeDayId) {
      setActiveDay(activePlan.id, resolvedDay.id);
    }
  }, [resolvedDay, activeDayId, activePlan.id, setActiveDay]);

  const dateLogs = useMemo(
    () =>
      state.logs.filter((l) => l.date === targetDate && l.status === "done"),
    [state.logs, targetDate]
  );

  const targetSets =
    resolvedDay?.exercises.reduce((acc, ex) => acc + ex.targetSets, 0) ?? 0;

  const doneCount = useMemo(() => {
    if (!resolvedDay) return 0;
    const ids = new Set(resolvedDay.exercises.map((e) => e.exerciseId));
    return dateLogs.filter((l) => ids.has(l.exerciseId)).length;
  }, [resolvedDay, dateLogs]);

  const dayVolumeKg = useMemo(
    () => Math.round(dateLogs.reduce((acc, l) => acc + l.weightKg * l.reps, 0)),
    [dateLogs]
  );

  const progressPct =
    targetSets > 0
      ? Math.min(100, Math.round((doneCount / targetSets) * 100))
      : 0;

  if (!hydrated) {
    return (
      <div className="space-y-3">
        <div className="h-28 animate-pulse rounded-[28px] bg-white/[0.04]" />
        <div className="h-52 animate-pulse rounded-[28px] bg-white/[0.04]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Navigation & Date Header (Image 1 & 3 style) */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <Link
          href="/"
          aria-label="Voltar para o Painel"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white backdrop-blur-md transition hover:bg-white/12 active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <div className="text-center">
          <p className="text-[11px] font-medium uppercase tracking-widest text-zinc-400">
            {formatReadableDatePt(targetDate)}
          </p>
          <p className="text-xs font-semibold text-white">
            {resolvedDay?.focus || activePlan.name}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            updateSyncConfig({
              autoRestTimer: state.syncConfig.autoRestTimer === false,
            })
          }
          aria-label="Alternar timer automático"
          className={`flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
            state.syncConfig.autoRestTimer !== false
              ? "border-[#ff8a3d]/35 bg-[#ff8a3d]/15 text-[#ff8a3d]"
              : "border-white/12 bg-white/[0.05] text-zinc-400"
          }`}
        >
          <Timer className="h-3.5 w-3.5" />
          <span>{state.syncConfig.autoRestTimer !== false ? "ON" : "OFF"}</span>
        </button>
      </div>

      {/* Workout Header Card */}
      <section className="bento-card p-4">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            progressPct === 100 ? "glow-lime" : "glow-amber"
          } opacity-55`}
        />

        <div className="relative">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-lg font-semibold leading-snug text-white">
                {resolvedDay?.name || "Treino"}
              </h1>
              <p className="mt-0.5 text-xs text-zinc-400">
                {resolvedDay ? `${resolvedDay.exercises.length} exercícios · ~${estimateWorkoutMinutes(resolvedDay)} min` : ""}
              </p>
            </div>
            <span className="font-telemetry rounded-full border border-white/10 bg-black/45 px-2.5 py-1 text-xs font-semibold text-[#d4ff33]">
              {doneCount}/{targetSets}
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ff8a3d] to-[#d4ff33] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-[#ff8a3d]" />
              <span className="font-telemetry text-zinc-200">
                {dayVolumeKg.toLocaleString("pt-BR")} kg
              </span>{" "}
              movidos
            </span>
            <span className="font-telemetry">{progressPct}% concluído</span>
          </div>
        </div>
      </section>

      {/* Quick Workout Switcher Pills (in case user wants to swap A/B/C today) */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto py-0.5">
        {activePlan.days.map((day) => {
          const selected = day.id === resolvedDay?.id;
          return (
            <button
              key={day.id}
              type="button"
              onClick={() => {
                setActiveDay(activePlan.id, day.id);
                router.replace(
                  `/treino?day=${encodeURIComponent(day.id)}&date=${targetDate}`
                );
              }}
              className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition active:scale-95 ${
                selected
                  ? "bg-white text-[#050507]"
                  : "border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {day.name.split("·")[0].trim()}
            </button>
          );
        })}
      </div>

      {/* Exercise Logger Cards */}
      {resolvedDay && resolvedDay.exercises.length > 0 ? (
        <div className="space-y-3">
          {resolvedDay.exercises.map((ex, idx) => (
            <ExerciseLoggerCard
              key={`${resolvedDay.id}-${ex.exerciseId}-${idx}`}
              planId={activePlan.id}
              dayName={resolvedDay.name}
              exercise={ex}
              targetDate={targetDate}
              onOpenGuide={setGuideExercise}
            />
          ))}
        </div>
      ) : (
        <div className="bento-card p-6 text-center text-sm text-zinc-400">
          Nenhum exercício neste treino. Edite ou importe uma ficha na aba{" "}
          <Link href="/fichas" className="text-[#d4ff33] underline">
            Fichas
          </Link>
          .
        </div>
      )}

      {progressPct === 100 && targetSets > 0 && (
        <div className="bento-card flex items-center gap-3 border-[#d4ff33]/40 p-4 text-sm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 glow-lime"
          />
          <CheckCircle2 className="relative h-6 w-6 shrink-0 text-[#d4ff33]" />
          <div className="relative">
            <p className="font-semibold text-white">Treino concluído!</p>
            <p className="text-xs text-zinc-300">
              Todas as séries registradas em {formatReadableDatePt(targetDate)}
              {remoteConfigured ? " e sincronizadas com o Sheets." : "."}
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

export default function TreinoPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-28 animate-pulse rounded-[28px] bg-white/[0.04]" />
          <div className="h-52 animate-pulse rounded-[28px] bg-white/[0.04]" />
        </div>
      }
    >
      <TreinoContent />
    </Suspense>
  );
}
