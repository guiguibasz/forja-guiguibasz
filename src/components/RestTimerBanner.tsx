"use client";

import React from "react";
import { Pause, Play, X } from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { MiniRingProgress } from "@/components/RadialGauge";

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

  return (
    <div className="fixed inset-x-0 bottom-[calc(5.1rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md px-4">
      <div
        className={`relative overflow-hidden rounded-[24px] border px-3.5 py-2.5 shadow-[0_24px_48px_rgba(0,0,0,0.9)] backdrop-blur-2xl transition-colors ${
          isFinished
            ? "border-[#2ee59d]/50 bg-[#0d1612]/95"
            : "border-white/12 bg-[#111218]/92"
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            isFinished ? "glow-emerald" : "glow-amber"
          }`}
        />

        <div className="relative flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <MiniRingProgress
              value={isFinished ? 1 : remainingSeconds}
              max={Math.max(1, timer.totalSeconds)}
              size={44}
              strokeColor={isFinished ? "#2ee59d" : "#ff8a3d"}
            >
              <span className="font-telemetry text-[10px] font-bold text-white">
                {isFinished ? "OK" : `${remainingSeconds}s`}
              </span>
            </MiniRingProgress>

            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-telemetry text-xl font-semibold tracking-tight text-white">
                  {isFinished ? "Pronto" : formatMMSS(remainingSeconds)}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                  {isFinished
                    ? "Descanso finalizado"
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

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => adjustRestTimer(-15)}
              className="flex h-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] px-2.5 text-[11px] font-semibold text-zinc-200 active:scale-95"
            >
              -15
            </button>
            <button
              type="button"
              onClick={() => adjustRestTimer(15)}
              className="flex h-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] px-2.5 text-[11px] font-semibold text-zinc-200 active:scale-95"
            >
              +15
            </button>
            <button
              type="button"
              onClick={togglePauseRestTimer}
              aria-label={isPaused ? "Retomar" : "Pausar"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#050507] active:scale-95"
            >
              {isPaused ? (
                <Play className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Pause className="h-3.5 w-3.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={dismissRestTimer}
              aria-label="Fechar timer"
              className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 hover:text-white active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
