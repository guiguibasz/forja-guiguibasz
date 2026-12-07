"use client";

import React, { useEffect, useState } from "react";
import { Calendar, Check, X } from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { getPlanWeekScheduleMap, WEEKDAYS_ORDERED } from "@/lib/schedule";
import type { WeekdayKey, WorkoutPlan } from "@/types/workout";

export function WeekScheduleModal({
  plan,
  open,
  onClose,
}: {
  plan: WorkoutPlan;
  open: boolean;
  onClose: () => void;
}) {
  const { updatePlanWeekSchedule } = useWorkoutStore();
  const [draft, setDraft] = useState<Record<WeekdayKey, string | "rest">>(() =>
    getPlanWeekScheduleMap(plan)
  );

  useEffect(() => {
    if (open) {
      setDraft(getPlanWeekScheduleMap(plan));
    }
  }, [open, plan]);

  if (!open) return null;

  const handleSave = () => {
    updatePlanWeekSchedule(plan.id, draft);
    onClose();
  };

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
          className="pointer-events-none absolute inset-0 glow-lime opacity-30"
        />

        <div className="relative mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#d4ff33]">
              <Calendar className="h-3 w-3" />
              Agenda da Semana
            </span>
            <h2 className="mt-2 text-lg font-semibold text-white">
              {plan.name}
            </h2>
            <p className="text-xs text-zinc-400">
              Escolha qual treino fazer em cada dia da semana.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative space-y-2.5">
          {WEEKDAYS_ORDERED.map((wd) => (
            <div
              key={wd.key}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-black/45 px-3.5 py-2.5"
            >
              <span className="w-24 text-xs font-semibold text-zinc-200">
                {wd.full}
              </span>
              <select
                value={draft[wd.key]}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    [wd.key]: e.target.value,
                  }))
                }
                aria-label={`Treino de ${wd.full}`}
                className="min-h-[38px] flex-1 rounded-xl border border-white/10 bg-[#12141a] px-3 text-xs font-medium text-white focus:border-white/30 focus:outline-none"
              >
                <option value="rest">Descanso / Livre</option>
                {plan.days.map((day) => (
                  <option key={day.id} value={day.id}>
                    {day.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="relative mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#d4ff33] px-4 text-sm font-bold text-[#050507] active:scale-98"
        >
          <Check className="h-4 w-4" />
          Salvar Agenda Semanal
        </button>
      </div>
    </div>
  );
}
