"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Dumbbell,
  Flame,
  Plus,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { buildCoachContextReport } from "@/lib/coach-export";
import { computeSummaryStats, getLocalDateStr } from "@/lib/metrics";
import {
  computePlanCycleStatus,
  estimateWorkoutMinutes,
  formatReadableDatePt,
  getScheduledDayForDate,
  getWeekCalendarSlots,
  shiftDateStr,
  summarizeLogsByDate,
} from "@/lib/schedule";
import { MiniRingProgress, TickArcGauge } from "@/components/RadialGauge";
import { WeekScheduleModal } from "@/components/WeekScheduleModal";

export default function DashboardPage() {
  const router = useRouter();
  const {
    state,
    hydrated,
    activePlan,
    remoteConfigured,
    syncNow,
    extendPlanDuration,
  } = useWorkoutStore();

  const todayStr = getLocalDateStr();
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const cycle = useMemo(
    () => computePlanCycleStatus(activePlan),
    [activePlan]
  );

  const handlePrepareNextBlock = async () => {
    try {
      const report = buildCoachContextReport(state);
      await navigator.clipboard?.writeText(report);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
    router.push("/fichas");
  };

  const weekSlots = useMemo(
    () => getWeekCalendarSlots(selectedDate, todayStr),
    [selectedDate, todayStr]
  );

  const logsByDate = useMemo(
    () => summarizeLogsByDate(state.logs),
    [state.logs]
  );

  const stats = useMemo(
    () => computeSummaryStats(state.logs, state.plans),
    [state.logs, state.plans]
  );

  const scheduledDay = useMemo(
    () => getScheduledDayForDate(activePlan, selectedDate),
    [activePlan, selectedDate]
  );

  const selectedDateLogs = useMemo(
    () =>
      state.logs.filter(
        (l) => l.date === selectedDate && l.status === "done"
      ),
    [state.logs, selectedDate]
  );

  const selectedTargetSets = scheduledDay
    ? scheduledDay.exercises.reduce((acc, ex) => acc + ex.targetSets, 0)
    : 0;

  const selectedDoneSetsForDay = useMemo(() => {
    if (!scheduledDay) return selectedDateLogs.length;
    const ids = new Set(scheduledDay.exercises.map((e) => e.exerciseId));
    const matched = selectedDateLogs.filter((l) => ids.has(l.exerciseId)).length;
    return matched > 0 ? matched : selectedDateLogs.length;
  }, [scheduledDay, selectedDateLogs]);

  const progressPct =
    selectedTargetSets > 0
      ? Math.min(
          100,
          Math.round((selectedDoneSetsForDay / selectedTargetSets) * 100)
        )
      : selectedDateLogs.length > 0
        ? 100
        : 0;

  const selectedDateSummary = logsByDate.get(selectedDate);

  const scheduledCountPerWeek = useMemo(() => {
    const uniqueWeekdays = new Set(
      activePlan.days.flatMap((d) => d.weekdays ?? [])
    );
    return uniqueWeekdays.size || Math.min(5, activePlan.days.length);
  }, [activePlan]);

  const recentDates = useMemo(() => {
    return Array.from(logsByDate.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 4);
  }, [logsByDate]);

  if (!hydrated) {
    return (
      <div className="space-y-3">
        <div className="h-24 animate-pulse rounded-[24px] bg-white/[0.04]" />
        <div className="h-72 animate-pulse rounded-[28px] bg-white/[0.04]" />
        <div className="h-28 animate-pulse rounded-[24px] bg-white/[0.04]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Editorial Greeting + Date + Schedule Config */}
      <div className="flex items-end justify-between gap-3 px-0.5 pt-1">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-zinc-400">
            {formatReadableDatePt(selectedDate)}
          </p>
          <h1 className="mt-0.5 text-[27px] font-medium leading-[1.12] tracking-tight text-white">
            {selectedDate === todayStr ? "Seu painel" : "Agenda do"}{" "}
            <span className="font-editorial text-[33px] italic font-normal text-zinc-100">
              {selectedDate === todayStr ? "de treino." : "dia."}
            </span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setScheduleOpen(true)}
          aria-label="Configurar dias da semana"
          className="flex h-10 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition hover:bg-white/12 active:scale-95"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#d4ff33]" />
          Agenda
        </button>
      </div>

      {/* Interactive 7-Day Calendar Strip */}
      <section className="bento-card-soft p-3">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => setSelectedDate((d) => shiftDateStr(d, -7))}
            aria-label="Semana anterior"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-300 active:scale-95"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <Calendar className="h-3 w-3 text-[#d4ff33]" />
              {activePlan.name.split("·")[0].trim()}
            </span>
            {selectedDate !== todayStr && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#d4ff33]"
              >
                Hoje
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSelectedDate((d) => shiftDateStr(d, 7))}
            aria-label="Próxima semana"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-300 active:scale-95"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekSlots.map((slot) => {
            const isSelected = slot.dateStr === selectedDate;
            const slotPlanned = getScheduledDayForDate(activePlan, slot.dateStr);
            const slotLog = logsByDate.get(slot.dateStr);
            const hasTrained = Boolean(slotLog && slotLog.setsCount > 0);

            return (
              <button
                key={slot.dateStr}
                type="button"
                onClick={() => setSelectedDate(slot.dateStr)}
                className={`flex flex-col items-center justify-between rounded-2xl border py-2 transition active:scale-95 ${
                  isSelected
                    ? "border-white bg-white text-[#050507] shadow-lg"
                    : slot.isToday
                      ? "border-[#d4ff33]/40 bg-[#d4ff33]/[0.08] text-white"
                      : "border-white/[0.06] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.06]"
                }`}
              >
                <span
                  className={`text-[10px] font-medium uppercase ${
                    isSelected ? "text-zinc-600" : "text-zinc-500"
                  }`}
                >
                  {slot.shortLabel}
                </span>
                <span className="font-telemetry mt-0.5 text-sm font-semibold">
                  {slot.dayNumber}
                </span>
                <span className="mt-1 flex h-2 items-center justify-center">
                  {hasTrained ? (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-[#050507]" : "bg-[#d4ff33]"
                      }`}
                    />
                  ) : slotPlanned ? (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-zinc-400" : "bg-[#ff8a3d]/70"
                      }`}
                    />
                  ) : (
                    <span className="h-1 w-1 rounded-full bg-zinc-700" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Block Cycle Progress / Expiration Alert (only when AI/plan specifies durationWeeks) */}
      {cycle && (cycle.status === "ok" ? (
        <Link
          href="/fichas"
          className="bento-card-soft flex items-center justify-between gap-3 px-4 py-2.5 text-xs transition hover:bg-white/[0.06]"
        >
          <div className="flex items-center gap-2 text-zinc-300">
            <span className="h-2 w-2 rounded-full bg-[#d4ff33]" />
            <span>
              Bloco{" "}
              <strong className="font-telemetry text-white">
                Semana {cycle.currentWeek} de {cycle.durationWeeks}
              </strong>
            </span>
          </div>
          <span className="font-telemetry text-[11px] text-zinc-400">
            {cycle.remainingDays}d restantes
          </span>
        </Link>
      ) : (
        <section className="bento-card border-[#ff8a3d]/40 p-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 glow-amber opacity-70"
          />
          <div className="relative flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff8a3d]/20 text-[#ff8a3d]">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#ff8a3d]">
                {cycle.status === "expired"
                  ? `Ficha vencida há ${Math.abs(cycle.remainingDays)} dia(s)`
                  : cycle.remainingDays === 0
                    ? "Último dia do bloco atual"
                    : `Reta final · faltam ${cycle.remainingDays} dia(s)`}
              </p>
              <p className="mt-0.5 text-xs text-zinc-300">
                Semana {cycle.actualWeek} do bloco de {cycle.durationWeeks}{" "}
                semanas. Hora de revisar cargas ou montar a próxima fase.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => extendPlanDuration(activePlan.id, 2)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-white/15 bg-white/[0.08] px-3 text-xs font-semibold text-white active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Estender +2 sem
                </button>
                <button
                  type="button"
                  onClick={handlePrepareNextBlock}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#d4ff33] px-3.5 text-xs font-bold text-[#050507] active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Montar Próxima Ficha
                </button>
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* Hero "Treino do Dia" Card with CTA to enter focused workout view */}
      {scheduledDay ? (
        <section className="bento-card p-5">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${
              progressPct === 100 ? "glow-lime" : "glow-amber"
            }`}
          />

          <div className="relative flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#ff8a3d]">
                <Dumbbell className="h-3 w-3" />
                {selectedDate === todayStr ? "Treino de Hoje" : "Treino Previsto"}
              </span>
              <h2 className="mt-2 text-lg font-semibold leading-snug text-white">
                {scheduledDay.name}
              </h2>
              <p className="mt-0.5 flex items-center gap-2 text-xs text-zinc-400">
                <span>{scheduledDay.exercises.length} exercícios</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />~
                  {estimateWorkoutMinutes(scheduledDay)} min
                </span>
              </p>
            </div>

            {progressPct === 100 && (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#d4ff33] text-[#050507]">
                <Check className="h-4 w-4" strokeWidth={2.8} />
              </span>
            )}
          </div>

          <div className="relative mt-2">
            <TickArcGauge
              value={selectedDoneSetsForDay}
              max={Math.max(1, selectedTargetSets)}
              displayValue={`${progressPct}%`}
              subtitle={
                selectedDoneSetsForDay > 0
                  ? `${selectedDoneSetsForDay} de ${selectedTargetSets} séries registradas`
                  : `${selectedTargetSets} séries programadas`
              }
              pillText={scheduledDay.focus || "Pronto para iniciar"}
              accentColor={progressPct === 100 ? "#2ee59d" : "#ff8a3d"}
              secondaryColor="#d4ff33"
            />
          </div>

          {/* Preview of exercises to do today */}
          <div className="relative mt-1 space-y-1.5 rounded-2xl border border-white/[0.07] bg-black/45 p-3">
            {scheduledDay.exercises.slice(0, 4).map((ex, i) => (
              <div
                key={`${ex.exerciseId}-${i}`}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="truncate text-zinc-200">{ex.name}</span>
                <span className="font-telemetry shrink-0 text-[11px] text-zinc-500">
                  {ex.targetSets}×{ex.targetReps}
                </span>
              </div>
            ))}
            {scheduledDay.exercises.length > 4 && (
              <p className="text-[11px] text-zinc-500">
                + {scheduledDay.exercises.length - 4} exercício(s) no treino...
              </p>
            )}
          </div>

          <Link
            href={`/treino?day=${encodeURIComponent(scheduledDay.id)}&date=${selectedDate}`}
            className="relative mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#d4ff33] px-5 text-sm font-bold text-[#050507] shadow-[0_0_28px_rgba(212,255,51,0.28)] transition active:scale-98"
          >
            <span>
              {selectedDoneSetsForDay > 0 && progressPct < 100
                ? "Continuar Treino"
                : progressPct === 100
                  ? "Ver / Editar Treino"
                  : "Entrar no Treino do Dia"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : (
        <section className="bento-card p-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 glow-emerald opacity-45"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#2ee59d]">
                <Coffee className="h-3 w-3" />
                Descanso Programado
              </span>
              <h2 className="mt-2 text-lg font-semibold text-white">
                Dia de recuperação
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                {selectedDateSummary
                  ? `Você registrou ${selectedDateSummary.setsCount} séries (${selectedDateSummary.volumeKg.toLocaleString("pt-BR")} kg) neste dia.`
                  : "Aproveite para recuperar ou escolha qualquer treino abaixo se quiser ir à academia."}
              </p>
            </div>
          </div>

          <div className="relative mt-4 flex flex-wrap gap-2">
            {activePlan.days.map((day) => (
              <Link
                key={day.id}
                href={`/treino?day=${encodeURIComponent(day.id)}&date=${selectedDate}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3.5 text-xs font-semibold text-white hover:bg-white/12 active:scale-95"
              >
                {day.name.split("·")[0].trim()}
                <ArrowRight className="h-3 w-3 text-[#d4ff33]" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Bento 3-Metric Strip (Goal Crusher style) */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="bento-card-soft flex flex-col justify-between p-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              {selectedDate === todayStr ? "Hoje" : "No dia"}
            </p>
            <p className="font-telemetry mt-0.5 text-base font-semibold text-white">
              {selectedDateSummary
                ? `${selectedDateSummary.volumeKg.toLocaleString("pt-BR")}kg`
                : "0 kg"}
            </p>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <MiniRingProgress
              value={Math.min(selectedDateSummary?.volumeKg ?? 0, 6000)}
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
              {stats.sessionsLast7Days}/{scheduledCountPerWeek}
            </p>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <MiniRingProgress
              value={stats.sessionsLast7Days}
              max={scheduledCountPerWeek}
              size={34}
              strokeColor="#d4ff33"
            >
              <TrendingUp className="h-3.5 w-3.5 text-[#d4ff33]" />
            </MiniRingProgress>
            <span className="text-[10px] text-zinc-500">Treinos</span>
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
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            </MiniRingProgress>
            <span className="text-[10px] text-zinc-400">
              {remoteConfigured ? "Sync" : "Sheets"}
            </span>
          </div>
        </button>
      </section>

      {/* Full Split Overview (jump to any workout anytime) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
            Divisão da Ficha
          </h2>
          <Link
            href="/fichas"
            className="text-xs font-medium text-zinc-400 hover:text-white"
          >
            Trocar ficha
          </Link>
        </div>

        <div className="space-y-2">
          {activePlan.days.map((day) => {
            const isTodayScheduled = scheduledDay?.id === day.id;
            return (
              <Link
                key={day.id}
                href={`/treino?day=${encodeURIComponent(day.id)}&date=${selectedDate}`}
                className="bento-card-soft flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-white/[0.06] active:scale-98"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-white">
                      {day.name}
                    </span>
                    {isTodayScheduled && (
                      <span className="rounded-full bg-[#d4ff33]/15 px-2 py-0.5 text-[10px] font-semibold text-[#d4ff33]">
                        Dia
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {day.exercises.length} exercícios
                    {day.weekdays && day.weekdays.length > 0
                      ? ` · ${day.weekdays.map((w) => w.toUpperCase()).join(", ")}`
                      : ""}
                  </p>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-300">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Activities (Image 1 style) */}
      {recentDates.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Atividades Recentes
            </h2>
            <Link
              href="/evolucao"
              className="text-xs font-medium text-zinc-400 hover:text-white"
            >
              Ver evolução
            </Link>
          </div>

          <div className="space-y-2">
            {recentDates.map(([dateStr, summary]) => (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                className="bento-card-soft flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.06]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-[#d4ff33]">
                    <Dumbbell className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {summary.dayNames[0] || "Treino registrado"}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {formatReadableDatePt(dateStr)}
                      {summary.hasInstinct ? " · via Instinct" : ""}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-telemetry text-xs font-semibold text-white">
                    {summary.volumeKg.toLocaleString("pt-BR")} kg
                  </p>
                  <p className="font-telemetry text-[10px] text-zinc-500">
                    {summary.setsCount} séries
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <WeekScheduleModal
        plan={activePlan}
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
      />
    </div>
  );
}
