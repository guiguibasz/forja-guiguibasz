"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { findExerciseMatch } from "@/data/exercises";
import { computeExerciseHistory, getLocalDateStr } from "@/lib/metrics";
import { MiniRingProgress } from "@/components/RadialGauge";
import type { PlanExercise, SetLog } from "@/types/workout";

interface DraftSetRow {
  weight: string;
  reps: string;
}

function parseDefaultReps(targetReps: string): string {
  const m = targetReps.match(/\d+/);
  return m ? m[0] : "10";
}

export function ExerciseLoggerCard({
  planId,
  dayName,
  exercise,
  targetDate,
  defaultGuideOpen = false,
}: {
  planId: string;
  dayName: string;
  exercise: PlanExercise;
  targetDate?: string;
  defaultGuideOpen?: boolean;
}) {
  const { state, logSet, removeSetLog, startRestTimer } = useWorkoutStore();
  const today = targetDate || getLocalDateStr();

  const [guideOpen, setGuideOpen] = useState(defaultGuideOpen);
  const [copiedHelp, setCopiedHelp] = useState(false);

  const exerciseDef = useMemo(
    () =>
      findExerciseMatch(
        exercise.exerciseId || exercise.name,
        state.customExercises
      ),
    [exercise.exerciseId, exercise.name, state.customExercises]
  );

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
          };
        } else if (!next[setNum]) {
          next[setNum] = {
            weight: prevSessionSet ? String(prevSessionSet.weightKg) : "",
            reps: prevSessionSet
              ? String(prevSessionSet.reps)
              : parseDefaultReps(exercise.targetReps),
          };
        }
      }
      return next;
    });
  }, [totalRows, todaySetsByNumber, previousPoint, exercise.targetReps]);

  const completedCount = todaySetsByNumber.size;
  const isExerciseComplete = completedCount >= exercise.targetSets;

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
    };

    const weightVal = Number(draft.weight.replace(",", ".")) || 0;
    const repsVal = Math.max(
      1,
      Math.round(
        Number(draft.reps.replace(",", ".")) ||
          Number(parseDefaultReps(exercise.targetReps)) ||
          10
      )
    );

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
      status: "done",
    });

    setDrafts((prev) => {
      const updated = { ...prev };
      for (let s = setNumber + 1; s <= totalRows; s += 1) {
        if (!todaySetsByNumber.has(s) && (!updated[s] || !updated[s].weight)) {
          updated[s] = {
            weight: weightVal > 0 ? String(weightVal) : "",
            reps: updated[s]?.reps || String(repsVal),
          };
        }
      }
      return updated;
    });

    if (state.syncConfig.autoRestTimer !== false) {
      startRestTimer(exercise.name, exercise.restSeconds);
    }
  };

  const ytQuery = encodeURIComponent(
    exerciseDef?.youtubeQuery || `${exercise.name} execucao correta`
  );

  const handleCopyInstinctHelp = async () => {
    const msg = `Instinct, estou na academia fazendo ${exercise.name}. Me tira uma dúvida rápida sobre execução e ajuste de carga? Meu último registro foi ${
      previousPoint
        ? `${previousPoint.maxWeightKg}kg (${previousPoint.date})`
        : "primeira vez fazendo"
    }.`;
    await navigator.clipboard?.writeText(msg);
    setCopiedHelp(true);
    setTimeout(() => setCopiedHelp(false), 1800);
  };

  return (
    <section className="bento-card p-4">
      {isExerciseComplete && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 glow-lime opacity-60"
        />
      )}

      {/* Header */}
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <MiniRingProgress
            value={completedCount}
            max={exercise.targetSets}
            size={46}
            strokeColor={isExerciseComplete ? "#d4ff33" : "#ff8a3d"}
          >
            <span className="font-telemetry text-[11px] font-semibold text-white">
              {completedCount}/{exercise.targetSets}
            </span>
          </MiniRingProgress>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                {exercise.muscleGroup}
              </span>
              <span className="font-telemetry">
                {exercise.targetSets}×{exercise.targetReps}
              </span>
              <button
                type="button"
                onClick={() =>
                  startRestTimer(exercise.name, exercise.restSeconds)
                }
                className="inline-flex items-center gap-1 text-zinc-400 transition hover:text-[#ff8a3d]"
              >
                <Clock className="h-3 w-3" />
                <span className="font-telemetry">{exercise.restSeconds}s</span>
              </button>
            </div>
            <h3 className="mt-1 text-lg font-semibold leading-snug tracking-tight text-white">
              {exercise.name}
            </h3>
          </div>
        </div>
      </div>

      {/* Focus / Orientation Note */}
      {exercise.notes && (
        <div className="relative mt-3 rounded-2xl border border-[#ff8a3d]/25 bg-[#ff8a3d]/[0.08] px-3.5 py-2 text-xs text-zinc-200">
          <span className="font-semibold text-[#ff8a3d]">Foco: </span>
          {exercise.notes}
        </div>
      )}

      {/* Inline Execution Guide + Video Toggle */}
      <div className="relative mt-2.5">
        <button
          type="button"
          onClick={() => setGuideOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08]"
        >
          <span className="flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5 text-[#d4ff33]" />
            Execução, erros comuns e vídeo
          </span>
          {guideOpen ? (
            <ChevronUp className="h-4 w-4 text-zinc-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-400" />
          )}
        </button>

        {guideOpen && (
          <div className="mt-2 space-y-2.5 rounded-2xl border border-white/[0.08] bg-black/50 p-3.5 text-xs">
            {exerciseDef ? (
              <>
                <div>
                  <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#2ee59d]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Pontos-chave de execução
                  </p>
                  <ul className="space-y-1 text-zinc-200">
                    {exerciseDef.cues.map((cue, idx) => (
                      <li key={idx} className="flex gap-1.5">
                        <span className="text-[#2ee59d]">•</span>
                        <span>{cue}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#ff8a3d]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Erros para evitar
                  </p>
                  <ul className="space-y-1 text-zinc-300">
                    {exerciseDef.commonMistakes.map((err, idx) => (
                      <li key={idx} className="flex gap-1.5">
                        <span className="text-[#ff8a3d]">•</span>
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <p className="text-zinc-400">
                Exercício personalizado da sua ficha. Assista ao vídeo ou
                pergunte ao Instinct abaixo.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href={`https://www.youtube.com/results?search_query=${ytQuery}`}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 text-[11px] font-semibold text-white active:scale-95"
              >
                <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
                Vídeo YouTube
              </a>
              <button
                type="button"
                onClick={handleCopyInstinctHelp}
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-white px-3 text-[11px] font-semibold text-[#050507] active:scale-95"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {copiedHelp ? "Copiado!" : "Dúvida Instinct"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Previous load clarity hint */}
      <div className="relative mt-3 flex items-center justify-between text-[11px] text-zinc-400">
        {previousPoint ? (
          <span className="inline-flex items-center gap-1.5">
            Última sessão ({previousPoint.date}):{" "}
            <strong className="font-telemetry text-zinc-200">
              {previousPoint.maxWeightKg}kg
            </strong>
            {previousPoint.sources.includes("instinct") && (
              <span className="inline-flex items-center gap-0.5 text-sky-300">
                <Sparkles className="h-2.5 w-2.5" />
                Instinct
              </span>
            )}
          </span>
        ) : (
          <span>
            1ª vez · as cargas de hoje ficam salvas para a próxima semana
          </span>
        )}
      </div>

      {/* Set Rows with explicit Anterior reference column */}
      <div className="relative mt-2.5 space-y-2">
        <div className="grid grid-cols-[1.8rem_3.8rem_1fr_1fr_2.8rem] items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
          <span>Set</span>
          <span>Ant.</span>
          <span>Carga (kg)</span>
          <span>Reps</span>
          <span className="text-right">Ok</span>
        </div>

        {Array.from({ length: totalRows }, (_, i) => i + 1).map((setNum) => {
          const logged = todaySetsByNumber.get(setNum);
          const isDone = Boolean(logged);
          const draft = drafts[setNum] ?? {
            weight: "",
            reps: parseDefaultReps(exercise.targetReps),
          };
          const prevSet =
            previousPoint?.sets.find((s) => s.setNumber === setNum) ??
            previousPoint?.sets[previousPoint.sets.length - 1];

          return (
            <div
              key={setNum}
              className={`grid grid-cols-[1.8rem_3.8rem_1fr_1fr_2.8rem] items-center gap-2 rounded-2xl border px-2 py-1.5 transition ${
                isDone
                  ? "border-[#d4ff33]/35 bg-[#d4ff33]/[0.08]"
                  : "border-white/[0.07] bg-white/[0.03]"
              }`}
            >
              <div className="flex flex-col items-center justify-center">
                <span
                  className={`font-telemetry text-xs font-semibold ${
                    isDone ? "text-[#d4ff33]" : "text-zinc-400"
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

              <span className="font-telemetry truncate text-[11px] text-zinc-500">
                {prevSet ? `${prevSet.weightKg}×${prevSet.reps}` : "—"}
              </span>

              <input
                type="text"
                inputMode="decimal"
                placeholder={prevSet ? String(prevSet.weightKg) : "kg"}
                value={draft.weight}
                disabled={isDone}
                onChange={(e) => updateDraft(setNum, "weight", e.target.value)}
                aria-label={`Carga da série ${setNum}`}
                className="font-telemetry min-h-[42px] w-full rounded-xl border border-white/[0.08] bg-black/40 px-2 text-center text-sm font-medium text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none disabled:border-transparent disabled:bg-transparent disabled:text-white"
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
                className="font-telemetry min-h-[42px] w-full rounded-xl border border-white/[0.08] bg-black/40 px-2 text-center text-sm font-medium text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none disabled:border-transparent disabled:bg-transparent disabled:text-white"
              />

              <button
                type="button"
                onClick={() => handleToggleSet(setNum)}
                aria-label={
                  isDone
                    ? `Desfazer série ${setNum}`
                    : `Concluir série ${setNum}`
                }
                className={`flex min-h-[42px] w-full items-center justify-center rounded-xl transition active:scale-90 ${
                  isDone
                    ? "bg-[#d4ff33] text-[#050507] shadow-[0_0_20px_rgba(212,255,51,0.35)]"
                    : "border border-white/12 bg-white/[0.07] text-zinc-300 hover:bg-white/15"
                }`}
              >
                <Check
                  className={`h-4 w-4 ${isDone ? "opacity-100" : "opacity-45"}`}
                  strokeWidth={isDone ? 2.8 : 2}
                />
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer actions */}
      <div className="relative mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExtraSets((n) => n + 1)}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-zinc-300 transition hover:bg-white/10 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          Série extra
        </button>

        {extraSets > 0 && (
          <button
            type="button"
            onClick={() => setExtraSets((n) => Math.max(0, n - 1))}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 py-1 text-xs text-zinc-500 hover:text-zinc-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remover
          </button>
        )}
      </div>
    </section>
  );
}
