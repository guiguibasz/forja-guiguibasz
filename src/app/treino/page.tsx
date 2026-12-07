"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Dumbbell,
  ListChecks,
  Play,
  SlidersHorizontal,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { getLocalDateStr } from "@/lib/metrics";
import {
  estimateWorkoutMinutes,
  formatReadableDatePt,
  getScheduledDayForDate,
} from "@/lib/schedule";
import { ExerciseLoggerCard } from "@/components/ExerciseLoggerCard";

type WorkoutPhase = "confirm" | "active" | "completed";
type ActiveViewMode = "guided" | "overview";

function TreinoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    state,
    hydrated,
    activePlan,
    setActiveDay,
    remoteConfigured,
    syncNow,
  } = useWorkoutStore();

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

  // Selected workout day (explicit ?day= or scheduled day for targetDate; null if Rest Day)
  const [chosenDayId, setChosenDayId] = useState<string | null>(null);
  const [showDayPicker, setShowDayPicker] = useState(false);
  const [phase, setPhase] = useState<WorkoutPhase>("confirm");
  const [phaseInitialized, setPhaseInitialized] = useState(false);
  const [viewMode, setViewMode] = useState<ActiveViewMode>("guided");
  const [currentExIdx, setCurrentExIdx] = useState(0);

  const selectedDay = useMemo(() => {
    if (chosenDayId) {
      const explicit = activePlan.days.find((d) => d.id === chosenDayId);
      if (explicit) return explicit;
    }
    if (paramDay) {
      const fromUrl = activePlan.days.find((d) => d.id === paramDay);
      if (fromUrl) return fromUrl;
    }
    return scheduledForDate;
  }, [activePlan.days, chosenDayId, paramDay, scheduledForDate]);

  const dateLogs = useMemo(
    () =>
      state.logs.filter((l) => l.date === targetDate && l.status === "done"),
    [state.logs, targetDate]
  );

  // If sets were already logged today for the selected day, jump straight to active mode
  useEffect(() => {
    if (!hydrated || phaseInitialized) return;
    setPhaseInitialized(true);
    if (selectedDay) {
      const ids = new Set(selectedDay.exercises.map((e) => e.exerciseId));
      const alreadyLoggedToday = dateLogs.some((l) => ids.has(l.exerciseId));
      if (alreadyLoggedToday) {
        setPhase("active");
        // Focus the first incomplete exercise
        const firstIncomplete = selectedDay.exercises.findIndex((ex) => {
          const doneForEx = dateLogs.filter(
            (l) => l.exerciseId === ex.exerciseId
          ).length;
          return doneForEx < ex.targetSets;
        });
        setCurrentExIdx(firstIncomplete >= 0 ? firstIncomplete : 0);
      }
    }
  }, [hydrated, phaseInitialized, selectedDay, dateLogs]);

  const targetSets =
    selectedDay?.exercises.reduce((acc, ex) => acc + ex.targetSets, 0) ?? 0;

  const doneCount = useMemo(() => {
    if (!selectedDay) return 0;
    const ids = new Set(selectedDay.exercises.map((e) => e.exerciseId));
    return dateLogs.filter((l) => ids.has(l.exerciseId)).length;
  }, [selectedDay, dateLogs]);

  const dayVolumeKg = useMemo(
    () => Math.round(dateLogs.reduce((acc, l) => acc + l.weightKg * l.reps, 0)),
    [dateLogs]
  );

  const progressPct =
    targetSets > 0
      ? Math.min(100, Math.round((doneCount / targetSets) * 100))
      : 0;

  const handleStartWorkout = () => {
    if (!selectedDay) return;
    setActiveDay(activePlan.id, selectedDay.id);
    setCurrentExIdx(0);
    setViewMode("guided");
    setPhase("active");
  };

  const handleFinishWorkout = () => {
    setPhase("completed");
    if (remoteConfigured) {
      syncNow({ silent: true });
    }
  };

  if (!hydrated) {
    return (
      <div className="space-y-3">
        <div className="h-36 animate-pulse rounded-[28px] bg-white/[0.04]" />
        <div className="h-64 animate-pulse rounded-[28px] bg-white/[0.04]" />
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // STATE 3: COMPLETED SUMMARY
  // ---------------------------------------------------------------------------
  if (phase === "completed" && selectedDay) {
    return (
      <div className="space-y-4 pt-2">
        <section className="bento-card border-[#d4ff33]/40 p-6 text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 glow-lime opacity-70"
          />
          <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#d4ff33] text-[#050507]">
            <CheckCircle2 className="h-7 w-7" strokeWidth={2.5} />
          </div>
          <h1 className="relative mt-4 text-2xl font-semibold text-white">
            Treino concluído!
          </h1>
          <p className="relative mt-1 text-xs text-zinc-300">
            {selectedDay.name} · {formatReadableDatePt(targetDate)}
          </p>

          <div className="relative mt-5 grid grid-cols-2 gap-2.5 text-left">
            <div className="rounded-2xl border border-white/[0.08] bg-black/45 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                Séries Feitas
              </p>
              <p className="font-telemetry mt-1 text-2xl font-light text-[#d4ff33]">
                {doneCount}
                <span className="text-sm text-zinc-500">/{targetSets}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-black/45 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                Volume Movido
              </p>
              <p className="font-telemetry mt-1 text-2xl font-light text-white">
                {dayVolumeKg.toLocaleString("pt-BR")}
                <span className="ml-1 text-xs text-zinc-400">kg</span>
              </p>
            </div>
          </div>

          <p className="relative mt-4 text-xs text-zinc-400">
            Suas cargas de hoje já ficaram salvas para aparecerem como
            referência na próxima semana
            {remoteConfigured ? " e sincronizadas com o Google Sheets." : "."}
          </p>

          <div className="relative mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#d4ff33] px-5 text-sm font-bold text-[#050507] active:scale-98"
            >
              Voltar ao Painel Inicial
            </button>
            <button
              type="button"
              onClick={() => setPhase("active")}
              className="flex min-h-[42px] w-full items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-xs font-semibold text-zinc-200"
            >
              Revisar ou editar séries
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // STATE 1: PRE-WORKOUT CONFIRMATION (OR REST-DAY WORKOUT PICKER)
  // ---------------------------------------------------------------------------
  if (phase === "confirm") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 pt-1">
          <Link
            href="/"
            aria-label="Voltar ao painel"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white backdrop-blur-md active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="text-center">
            <p className="text-[11px] font-medium uppercase tracking-widest text-zinc-400">
              {formatReadableDatePt(targetDate)}
            </p>
            <p className="text-xs font-semibold text-white">
              {activePlan.name}
            </p>
          </div>
          <div className="w-10" />
        </div>

        {!selectedDay || showDayPicker ? (
          <section className="bento-card p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 glow-emerald opacity-40"
            />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#2ee59d]">
                <Coffee className="h-3 w-3" />
                {!scheduledForDate ? "Dia de Descanso" : "Trocar Treino"}
              </span>
              <h1 className="mt-2 text-xl font-semibold text-white">
                {!scheduledForDate
                  ? "Hoje é descanso — qual treino quer fazer?"
                  : "Escolha qual treino vai fazer hoje"}
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                Selecione uma ficha abaixo para conferir os exercícios antes de
                iniciar.
              </p>

              <div className="mt-4 space-y-2.5">
                {activePlan.days.map((day) => (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => {
                      setChosenDayId(day.id);
                      setShowDayPicker(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/45 px-4 py-3.5 text-left transition hover:bg-white/[0.08] active:scale-98"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {day.name}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {day.focus ? `${day.focus} · ` : ""}
                        {day.exercises.length} exercícios · ~
                        {estimateWorkoutMinutes(day)} min
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#d4ff33]" />
                  </button>
                ))}
              </div>

              {selectedDay && showDayPicker && (
                <button
                  type="button"
                  onClick={() => setShowDayPicker(false)}
                  className="mt-3 w-full py-2 text-xs text-zinc-400 hover:text-white"
                >
                  Cancelar troca
                </button>
              )}
            </div>
          </section>
        ) : (
          <section className="bento-card p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 glow-amber opacity-60"
            />

            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#ff8a3d]">
                <Dumbbell className="h-3 w-3" />
                {scheduledForDate?.id === selectedDay.id
                  ? "Treino Previsto Hoje"
                  : "Treino Selecionado"}
              </span>
              <h1 className="mt-2 text-2xl font-semibold leading-tight text-white">
                {selectedDay.name}
              </h1>
              <p className="mt-1 flex items-center gap-2 text-xs text-zinc-300">
                {selectedDay.focus && <span>{selectedDay.focus}</span>}
                {selectedDay.focus && <span>·</span>}
                <span>{selectedDay.exercises.length} exercícios</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />~
                  {estimateWorkoutMinutes(selectedDay)} min
                </span>
              </p>

              {/* Resumo do que tem pra fazer antes de iniciar */}
              <div className="mt-4 space-y-2 rounded-2xl border border-white/[0.08] bg-black/50 p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                  O que tem para fazer hoje
                </p>
                {selectedDay.exercises.map((ex, idx) => (
                  <div
                    key={`${ex.exerciseId}-${idx}`}
                    className="flex items-start justify-between gap-2 border-b border-white/[0.05] pb-2 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-100">
                        {idx + 1}. {ex.name}
                      </p>
                      {ex.notes && (
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          {ex.notes}
                        </p>
                      )}
                    </div>
                    <span className="font-telemetry shrink-0 text-[11px] text-zinc-400">
                      {ex.targetSets}×{ex.targetReps}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleStartWorkout}
                className="mt-4 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#d4ff33] px-5 text-sm font-bold text-[#050507] shadow-[0_0_28px_rgba(212,255,51,0.28)] active:scale-98"
              >
                <Play className="h-4 w-4 fill-current" />
                Iniciar {selectedDay.name.split("·")[0].trim()}
              </button>

              <button
                type="button"
                onClick={() => setShowDayPicker(true)}
                className="mt-2.5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] text-xs font-medium text-zinc-300 hover:bg-white/[0.08]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Fazer outro treino hoje (trocar)
              </button>
            </div>
          </section>
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // STATE 2: ACTIVE GUIDED WORKOUT (PASSO A PASSO + RESUMO GERAL)
  // ---------------------------------------------------------------------------
  const exercises = selectedDay?.exercises ?? [];
  const safeIdx = Math.min(currentExIdx, Math.max(0, exercises.length - 1));
  const currentExercise = exercises[safeIdx];

  return (
    <div className="space-y-4">
      {/* Clean Active Workout Header */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setPhase("confirm")}
          aria-label="Voltar ao resumo pré-treino"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white backdrop-blur-md active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="min-w-0 text-center">
          <p className="truncate text-xs font-semibold text-white">
            {selectedDay?.name}
          </p>
          <p className="font-telemetry text-[11px] text-zinc-400">
            {doneCount}/{targetSets} séries ({progressPct}%) ·{" "}
            {dayVolumeKg.toLocaleString("pt-BR")} kg
          </p>
        </div>

        <button
          type="button"
          onClick={handleFinishWorkout}
          className="flex h-10 items-center rounded-full bg-white px-3.5 text-xs font-bold text-[#050507] active:scale-95"
        >
          Finalizar
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#ff8a3d] to-[#d4ff33] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Mode Switcher: Passo a Passo vs Resumo Geral */}
      <div className="grid grid-cols-2 gap-1.5 rounded-full border border-white/10 bg-white/[0.04] p-1">
        <button
          type="button"
          onClick={() => setViewMode("guided")}
          className={`min-h-[38px] rounded-full text-xs font-semibold transition ${
            viewMode === "guided"
              ? "bg-white text-[#050507]"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          Exercício {safeIdx + 1} de {exercises.length}
        </button>
        <button
          type="button"
          onClick={() => setViewMode("overview")}
          className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition ${
            viewMode === "overview"
              ? "bg-white text-[#050507]"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <ListChecks className="h-3.5 w-3.5" />
          Resumo Geral
        </button>
      </div>

      {viewMode === "guided" && currentExercise && selectedDay ? (
        <>
          {/* Stepper Dots for all exercises in this workout */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5">
            {exercises.map((ex, idx) => {
              const exDoneCount = dateLogs.filter(
                (l) => l.exerciseId === ex.exerciseId
              ).length;
              const isExDone = exDoneCount >= ex.targetSets;
              const isCurrent = idx === safeIdx;
              return (
                <button
                  key={`${ex.exerciseId}-${idx}`}
                  type="button"
                  onClick={() => setCurrentExIdx(idx)}
                  className={`flex h-9 min-w-[2.25rem] shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition ${
                    isCurrent
                      ? "border-white bg-white text-[#050507]"
                      : isExDone
                        ? "border-[#d4ff33]/40 bg-[#d4ff33]/15 text-[#d4ff33]"
                        : "border-white/10 bg-white/[0.04] text-zinc-400"
                  }`}
                >
                  {isExDone && !isCurrent ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>

          <ExerciseLoggerCard
            key={`${selectedDay.id}-${currentExercise.exerciseId}-${safeIdx}`}
            planId={activePlan.id}
            dayName={selectedDay.name}
            exercise={currentExercise}
            targetDate={targetDate}
          />

          {/* Step Navigation Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => setCurrentExIdx((i) => Math.max(0, i - 1))}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-4 text-xs font-semibold text-white disabled:opacity-35 active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" />
              Anterior
            </button>

            {safeIdx < exercises.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentExIdx((i) => Math.min(exercises.length - 1, i + 1))
                }
                className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-[#d4ff33] px-4 text-xs font-bold text-[#050507] active:scale-95"
              >
                Próximo Exercício
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinishWorkout}
                className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-[#d4ff33] px-4 text-xs font-bold text-[#050507] active:scale-95"
              >
                <Check className="h-4 w-4" />
                Finalizar Treino
              </button>
            )}
          </div>
        </>
      ) : (
        /* Resumo Geral View */
        <div className="space-y-2.5">
          {exercises.map((ex, idx) => {
            const exDoneCount = dateLogs.filter(
              (l) => l.exerciseId === ex.exerciseId
            ).length;
            const isExDone = exDoneCount >= ex.targetSets;
            return (
              <button
                key={`${ex.exerciseId}-${idx}`}
                type="button"
                onClick={() => {
                  setCurrentExIdx(idx);
                  setViewMode("guided");
                }}
                className={`bento-card-soft flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.06] ${
                  isExDone ? "border-[#d4ff33]/35" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-telemetry text-xs text-zinc-500">
                      {idx + 1}.
                    </span>
                    <span className="truncate text-sm font-semibold text-white">
                      {ex.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {ex.muscleGroup} · {ex.targetSets}×{ex.targetReps} ·{" "}
                    {ex.restSeconds}s
                  </p>
                  {ex.notes && (
                    <p className="mt-1 truncate text-[11px] text-[#ff8a3d]/90">
                      {ex.notes}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`font-telemetry rounded-full px-2.5 py-1 text-xs font-semibold ${
                      isExDone
                        ? "bg-[#d4ff33] text-[#050507]"
                        : "border border-white/10 bg-black/40 text-zinc-300"
                    }`}
                  >
                    {exDoneCount}/{ex.targetSets}
                  </span>
                  <ArrowRight className="h-4 w-4 text-zinc-500" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function TreinoPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-36 animate-pulse rounded-[28px] bg-white/[0.04]" />
          <div className="h-64 animate-pulse rounded-[28px] bg-white/[0.04]" />
        </div>
      }
    >
      <TreinoContent />
    </Suspense>
  );
}
