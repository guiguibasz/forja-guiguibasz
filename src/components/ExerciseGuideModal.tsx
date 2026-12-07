"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  X,
} from "lucide-react";
import { findExerciseMatch } from "@/data/exercises";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { computeExerciseHistory } from "@/lib/metrics";
import type { PlanExercise } from "@/types/workout";

export function ExerciseGuideModal({
  exercise,
  onClose,
}: {
  exercise: PlanExercise | null;
  onClose: () => void;
}) {
  const { state } = useWorkoutStore();

  if (!exercise) return null;

  const def = findExerciseMatch(
    exercise.exerciseId || exercise.name,
    state.customExercises
  );
  const history = computeExerciseHistory(
    state.logs,
    exercise.exerciseId || exercise.name,
    state.customExercises
  );
  const lastSession = history[history.length - 1];
  const prWeight = history.reduce(
    (max, pt) => Math.max(max, pt.maxWeightKg),
    0
  );

  const ytQuery = encodeURIComponent(
    def?.youtubeQuery || `${exercise.name} execucao correta`
  );
  const instinctPrompt = `Instinct, estou na academia fazendo ${exercise.name}. Me tira uma dúvida rápida sobre execução e ajuste de carga? Meu último registro foi ${
    lastSession
      ? `${lastSession.maxWeightKg}kg (${lastSession.date})`
      : "sem histórico ainda"
  }.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-950 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
              {def?.muscleGroup ?? exercise.muscleGroup}
            </span>
            <h2 className="mt-1.5 text-lg font-bold text-white">
              {exercise.name}
            </h2>
            <p className="text-xs text-zinc-400">
              {def?.equipment || "Equipamento padrão"} · Meta{" "}
              {exercise.targetSets}×{exercise.targetReps} · Descanso{" "}
              {exercise.restSeconds}s
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick stats */}
        <div className="mb-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500">
              Recorde de carga
            </div>
            <div className="mt-0.5 text-lg font-bold text-emerald-400">
              {prWeight > 0 ? `${prWeight} kg` : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500">
              Último treino
            </div>
            <div className="mt-0.5 text-sm font-semibold text-zinc-200">
              {lastSession
                ? `${lastSession.maxWeightKg}kg · ${lastSession.totalSets} séries`
                : "Ainda não registrado"}
            </div>
          </div>
        </div>

        {def ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3.5">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Pontos-chave de execução
              </h3>
              <ul className="space-y-1.5 text-sm text-zinc-200">
                {def.cues.map((cue, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-emerald-500">•</span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3.5">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5" />
                Erros comuns para evitar
              </h3>
              <ul className="space-y-1.5 text-sm text-zinc-300">
                {def.commonMistakes.map((err, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-amber-500">•</span>
                    <span>{err}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 text-sm text-zinc-400">
            Exercício customizado da sua ficha. Use o botão abaixo para ver vídeo
            de execução ou perguntar direto pro Instinct.
          </div>
        )}

        {exercise.notes && (
          <div className="mt-3 rounded-2xl border border-sky-500/20 bg-sky-950/20 p-3 text-xs text-sky-200">
            <span className="font-semibold">Obs. da ficha:</span>{" "}
            {exercise.notes}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <a
            href={`https://www.youtube.com/results?search_query=${ytQuery}`}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm font-medium text-zinc-100 active:scale-98"
          >
            <ExternalLink className="h-4 w-4 text-zinc-400" />
            Ver execução (YouTube)
          </a>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(instinctPrompt).catch(() => undefined);
              onClose();
            }}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-500/15 px-3 py-2.5 text-sm font-semibold text-emerald-300 active:scale-98"
          >
            <MessageCircle className="h-4 w-4" />
            Copiar dúvida p/ Instinct
          </button>
        </div>
      </div>
    </div>
  );
}
