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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bento-card max-h-[86dvh] w-full max-w-md overflow-y-auto rounded-b-none p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 glow-amber opacity-35"
        />

        <div className="relative mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#d4ff33]">
              {def?.muscleGroup ?? exercise.muscleGroup}
            </span>
            <h2 className="mt-2 text-lg font-semibold tracking-tight text-white">
              {exercise.name}
            </h2>
            <p className="text-xs text-zinc-400">
              {def?.equipment || "Equipamento padrão"} · Meta{" "}
              <span className="font-telemetry">
                {exercise.targetSets}×{exercise.targetReps}
              </span>{" "}
              ·{" "}
              <span className="font-telemetry">{exercise.restSeconds}s</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Telemetry */}
        <div className="relative mb-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-white/[0.08] bg-black/45 p-3.5">
            <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
              Recorde
            </div>
            <div className="font-telemetry mt-1 text-xl font-light text-[#d4ff33]">
              {prWeight > 0 ? `${prWeight} kg` : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-black/45 p-3.5">
            <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
              Último treino
            </div>
            <div className="mt-1 text-sm font-medium text-zinc-200">
              {lastSession
                ? `${lastSession.maxWeightKg}kg · ${lastSession.totalSets} séries`
                : "Sem histórico"}
            </div>
          </div>
        </div>

        {def ? (
          <div className="relative space-y-3">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
              <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#2ee59d]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Pontos-chave de execução
              </h3>
              <ul className="space-y-1.5 text-sm text-zinc-200">
                {def.cues.map((cue, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-[#2ee59d]">•</span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
              <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#ff8a3d]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Erros para evitar
              </h3>
              <ul className="space-y-1.5 text-sm text-zinc-300">
                {def.commonMistakes.map((err, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-[#ff8a3d]">•</span>
                    <span>{err}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="relative rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 text-sm text-zinc-400">
            Exercício customizado da sua ficha. Use o botão abaixo para ver vídeo
            de execução ou perguntar direto pro Instinct.
          </div>
        )}

        {exercise.notes && (
          <div className="relative mt-3 rounded-2xl border border-sky-400/20 bg-sky-500/10 p-3 text-xs text-sky-200">
            <span className="font-semibold">Obs. da ficha:</span>{" "}
            {exercise.notes}
          </div>
        )}

        <div className="relative mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <a
            href={`https://www.youtube.com/results?search_query=${ytQuery}`}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white active:scale-95"
          >
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
            Ver execução (YouTube)
          </a>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(instinctPrompt).catch(() => undefined);
              onClose();
            }}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#050507] active:scale-95"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Copiar dúvida p/ Instinct
          </button>
        </div>
      </div>
    </div>
  );
}
