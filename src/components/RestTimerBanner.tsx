"use client";

import React from "react";
import { Pause, Play, Timer, X } from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";

function formatMMSS(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function RestTimerBanner() {
  const {
    timer,
    remainingSeconds,
    adjustRestTimer,
    togglePauseRestTimer,
    dismissRestTimer,
  } = useWorkoutStore();

  if (!timer) return null;

  const isFinished = remainingSeconds === 0;
  const isPaused = timer.pausedRemainingSec !== null;
  const pct =
    timer.totalSeconds > 0
      ? Math.min(100, Math.max(0, (remainingSeconds / timer.totalSeconds) * 100))
      : 0;

  return (
    <div className="fixed inset-x-0 bottom-[calc(4.3rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md px-3">
      <div
        className={`relative overflow-hidden rounded-2xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-xl transition-colors ${
          isFinished
            ? "border-emerald-500/60 bg-emerald-950/90"
            : "border-zinc-700/80 bg-zinc-900/95"
        }`}
      >
        <div
          className={`absolute bottom-0 left-0 h-1 transition-all duration-300 ${
            isFinished ? "bg-emerald-400" : "bg-amber-400"
          }`}
          style={{ width: `${isFinished ? 100 : pct}%` }}
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                isFinished
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-amber-500/15 text-amber-400"
              }`}
            >
              <Timer className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-lg font-bold tracking-tight text-white">
                  {isFinished ? "Bora!" : formatMMSS(remainingSeconds)}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  {isFinished
                    ? "Descanso concluído"
                    : isPaused
                      ? "Pausado"
                      : "Descanso"}
                </span>
              </div>
              <p className="truncate text-xs text-zinc-400">
                {timer.exerciseName}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => adjustRestTimer(-15)}
              className="rounded-lg border border-zinc-700 bg-zinc-800/80 px-2 py-1.5 text-xs font-semibold text-zinc-200 active:scale-95"
            >
              -15s
            </button>
            <button
              type="button"
              onClick={() => adjustRestTimer(15)}
              className="rounded-lg border border-zinc-700 bg-zinc-800/80 px-2 py-1.5 text-xs font-semibold text-zinc-200 active:scale-95"
            >
              +15s
            </button>
            <button
              type="button"
              onClick={togglePauseRestTimer}
              aria-label={isPaused ? "Retomar" : "Pausar"}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800/80 text-zinc-200 active:scale-95"
            >
              {isPaused ? (
                <Play className="h-3.5 w-3.5" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={dismissRestTimer}
              aria-label="Fechar timer"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:text-white active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
