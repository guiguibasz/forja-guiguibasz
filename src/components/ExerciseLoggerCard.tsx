"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  HelpCircle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { computeExerciseHistory, getLocalDateStr } from "@/lib/metrics";
import type { PlanExercise, SetLog } from "@/types/workout";

interface DraftSetRow {
  weight: string;
  reps: string;
  rpe: string;
}

function parseDefaultReps(targetReps: string): string {
  const m = targetReps.match(/\d+/);
  return m ? m[0] : "10";
}

export function ExerciseLoggerCard({
  planId,
  dayName,
  exercise,
  onOpenGuide,
}: {
  planId: string;
  dayName: string;
  exercise: PlanExercise;
  onOpenGuide: (ex: PlanExercise) => void;
}) {
  const { state, logSet, removeSetLog, startRestTimer } = useWorkoutStore();
  const today = getLocalDateStr();

  const history = useMemo(
    () =>
      computeExerciseHistory(
        state.logs,
        exercise.exerciseId || exercise.name,
        state.customExercises
      ),
    [state.logs, exercise.exerciseId, exercise.name, state.customExercises]
  );

  const todayPoint = history.find((h) => h.date === today);
  const previousPoint = useMemo(() => {
    const past = history.filter((h) => h.date < today);
    return past[past.length - 1];
  }, [history, today]);

  const todaySetsByNumber = useMemo(() => {
    const map = new Map<number, SetLog>();
    for (const s of todayPoint?.sets ?? []) {
      map.set(s.setNumber, s);
    }
    return map;
  }, [todayPoint]);

  const [extraSets, setExtraSets] = useState(0);
  const totalRows = Math.max(
    exercise.targetSets + extraSets,
    todayPoint?.sets.reduce((m, s) => Math.max(m, s.setNumber), 0) ?? 0
  );

  const [drafts, setDrafts] = useState<Record<number, DraftSetRow>>({});

  // Sync draft defaults from today's logged sets or last historical session
  useEffect(() => {
    setDrafts((prev) => {
      const next: Record<number, DraftSetRow> = { ...prev };
      for (let setNum = 1; setNum <= totalRows; setNum += 1) {
        const logged = todaySetsByNumber.get(setNum);
        const prevSessionSet =
          previousPoint?.sets.find((s) => s.setNumber === setNum) ??
          previousPoint?.sets[previousPoint.sets.length - 1];

        if (logged) {
          next[setNum] = {
            weight: String(logged.weightKg),
            reps: String(logged.reps),
            rpe: logged.rpe ? String(logged.rpe) : "",
          };
        } else if (!next[setNum]) {
          next[setNum] = {
            weight: prevSessionSet ? String(prevSessionSet.weightKg) : "",
            reps: prevSessionSet
              ? String(prevSessionSet.reps)
              : parseDefaultReps(exercise.targetReps),
            rpe: "",
          };
        }
      }
      return next;
    });
  }, [totalRows, todaySetsByNumber, previousPoint, exercise.targetReps]);

  const completedCount = todaySetsByNumber.size;

  const updateDraft = (
    setNumber: number,
    field: keyof DraftSetRow,
    value: string
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [setNumber]: {
        ...(prev[setNumber] ?? {
          weight: "",
          reps: parseDefaultReps(exercise.targetReps),
          rpe: "",
        }),
        [field]: value,
      },
    }));
  };

  const handleToggleSet = (setNumber: number) => {
    const existing = todaySetsByNumber.get(setNumber);
    if (existing) {
      removeSetLog(existing.logId);
      return;
    }

    const draft = drafts[setNumber] ?? {
      weight: "",
      reps: parseDefaultReps(exercise.targetReps),
      rpe: "",
    };

    const weightVal = Number(draft.weight.replace(",", ".")) || 0;
    const repsVal = Math.max(
      1,
      Math.round(Number(draft.reps.replace(",", ".")) || Number(parseDefaultReps(exercise.targetReps)) || 10)
    );
    const rpeVal = Number(draft.rpe.replace(",", "."));

    logSet({
      date: today,
      source: "app",
      planId,
      dayName,
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.name,
      setNumber,
      weightKg: weightVal,
      reps: repsVal,
      rpe: rpeVal > 0 && rpeVal <= 10 ? rpeVal : undefined,
      status: "done",
    });

    // Propagate entered weight to upcoming empty rows so user doesn't retype
    setDrafts((prev) => {
      const updated = { ...prev };
      for (let s = setNumber + 1; s <= totalRows; s += 1) {
        if (!todaySetsByNumber.has(s) && (!updated[s] || !updated[s].weight)) {
          updated[s] = {
            weight: weightVal > 0 ? String(weightVal) : "",
            reps: updated[s]?.reps || String(repsVal),
            rpe: updated[s]?.rpe || "",
          };
        }
      }
      return updated;
    });

    if (state.syncConfig.autoRestTimer !== false) {
      startRestTimer(exercise.name, exercise.restSeconds);
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/75 p-4 shadow-sm">
      {/* Exercise Title & Meta */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
              {exercise.muscleGroup}
            </span>
            <span className="text-xs text-zinc-400">
              {exercise.targetSets}×{exercise.targetReps}
            </span>
            <span className="text-xs text-zinc-600">·</span>
            <button
              type="button"
              onClick={() => startRestTimer(exercise.name, exercise.restSeconds)}
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-amber-300"
            >
              <Clock className="h-3 w-3" />
              {exercise.restSeconds}s
            </button>
          </div>
          <h3 className="mt-1 text-base font-bold leading-snug text-white">
            {exercise.name}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              completedCount >= exercise.targetSets
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {completedCount}/{exercise.targetSets}
          </span>
          <button
            type="button"
            onClick={() => onOpenGuide(exercise)}
            aria-label={`Ajuda de execução para ${exercise.name}`}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-white active:scale-95"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Previous reference or notes */}
      {(previousPoint || exercise.notes) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
          {previousPoint && (
            <span className="inline-flex items-center gap-1 text-zinc-300">
              Último: <strong>{previousPoint.maxWeightKg}kg</strong> ×{" "}
              {previousPoint.sets[0]?.reps ?? "-"}
              {previousPoint.sources.includes("instinct") && (
                <span className="ml-1 inline-flex items-center gap-0.5 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  Instinct
                </span>
              )}
            </span>
          )}
          {exercise.notes && (
            <span className="text-zinc-500">· {exercise.notes}</span>
          )}
        </div>
      )}

      {/* Set Rows */}
      <div className="mt-3 space-y-2">
        <div className="grid grid-cols-[2.2rem_1fr_1fr_3.2rem_3rem] items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          <span>Série</span>
          <span>Carga (kg)</span>
          <span>Reps</span>
          <span className="text-center">RPE</span>
          <span className="text-right">Ok</span>
        </div>

        {Array.from({ length: totalRows }, (_, i) => i + 1).map((setNum) => {
          const logged = todaySetsByNumber.get(setNum);
          const isDone = Boolean(logged);
          const draft = drafts[setNum] ?? {
            weight: "",
            reps: parseDefaultReps(exercise.targetReps),
            rpe: "",
          };
          const prevSet = previousPoint?.sets.find(
            (s) => s.setNumber === setNum
          );

          return (
            <div
              key={setNum}
              className={`grid grid-cols-[2.2rem_1fr_1fr_3.2rem_3rem] items-center gap-2 rounded-xl border px-1.5 py-1.5 transition ${
                isDone
                  ? "border-emerald-500/35 bg-emerald-500/10"
                  : "border-zinc-800/80 bg-zinc-950/60"
              }`}
            >
              <div className="flex flex-col items-center justify-center">
                <span
                  className={`text-xs font-bold ${
                    isDone ? "text-emerald-300" : "text-zinc-400"
                  }`}
                >
                  {setNum}
                </span>
                {logged?.source === "instinct" && (
                  <Sparkles
                    className="h-2.5 w-2.5 text-sky-400"
                    aria-label="Registrado pelo Instinct"
                  />
                )}
              </div>

              <input
                type="text"
                inputMode="decimal"
                placeholder={prevSet ? String(prevSet.weightKg) : "0"}
                value={draft.weight}
                disabled={isDone}
                onChange={(e) => updateDraft(setNum, "weight", e.target.value)}
                aria-label={`Carga da série ${setNum}`}
                className="min-h-[40px] w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-2 text-center text-sm font-semibold text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none disabled:border-transparent disabled:bg-transparent disabled:text-emerald-200"
              />

              <input
                type="text"
                inputMode="numeric"
                placeholder={
                  prevSet
                    ? String(prevSet.reps)
                    : parseDefaultReps(exercise.targetReps)
                }
                value={draft.reps}
                disabled={isDone}
                onChange={(e) => updateDraft(setNum, "reps", e.target.value)}
                aria-label={`Repetições da série ${setNum}`}
                className="min-h-[40px] w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-2 text-center text-sm font-semibold text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none disabled:border-transparent disabled:bg-transparent disabled:text-emerald-200"
              />

              <input
                type="text"
                inputMode="decimal"
                placeholder="—"
                value={draft.rpe}
                disabled={isDone}
                onChange={(e) => updateDraft(setNum, "rpe", e.target.value)}
                aria-label={`RPE da série ${setNum}`}
                className="min-h-[40px] w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-1 text-center text-xs font-medium text-zinc-200 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none disabled:border-transparent disabled:bg-transparent disabled:text-emerald-300"
              />

              <button
                type="button"
                onClick={() => handleToggleSet(setNum)}
                aria-label={
                  isDone
                    ? `Desfazer série ${setNum}`
                    : `Concluir série ${setNum}`
                }
                className={`flex min-h-[40px] w-full items-center justify-center rounded-lg font-semibold transition active:scale-95 ${
                  isDone
                    ? "bg-emerald-500 text-zinc-950"
                    : "border border-zinc-700 bg-zinc-800 text-zinc-200 hover:border-emerald-500/50"
                }`}
              >
                {isDone ? (
                  <Check className="h-4 w-4" strokeWidth={2.8} />
                ) : (
                  <Check className="h-4 w-4 opacity-50" />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer actions */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExtraSets((n) => n + 1)}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          Série extra
        </button>

        {extraSets > 0 && (
          <button
            type="button"
            onClick={() => setExtraSets((n) => Math.max(0, n - 1))}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs text-zinc-500 hover:text-zinc-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remover extra
          </button>
        )}
      </div>
    </section>
  );
}
