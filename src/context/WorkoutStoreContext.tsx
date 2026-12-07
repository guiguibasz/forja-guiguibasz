"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  appendOutbox,
  createInitialState,
  loadDatabaseState,
  saveDatabaseState,
} from "@/lib/storage";
import {
  checkServerSyncAvailability,
  isRemoteSyncConfigured,
  runBidirectionalSync,
  type EnvSyncAvailability,
} from "@/lib/sync-client";
import { getLocalDateStr } from "@/lib/metrics";
import {
  computePlanCycleStatus,
  getScheduledDayForDate,
  WEEKDAYS_ORDERED,
} from "@/lib/schedule";
import type {
  AppDatabaseState,
  BodyMetric,
  ExerciseDefinition,
  SetLog,
  SyncConfig,
  WeekdayKey,
  WorkoutPlan,
} from "@/types/workout";

interface RestTimerState {
  exerciseName: string;
  totalSeconds: number;
  endTimeMs: number;
  pausedRemainingSec: number | null;
}

interface WorkoutStoreContextValue {
  state: AppDatabaseState;
  hydrated: boolean;
  isOnline: boolean;
  isSyncing: boolean;
  syncMessage: string | null;
  syncError: string | null;
  envAvailability: EnvSyncAvailability;
  remoteConfigured: boolean;
  activePlan: WorkoutPlan;
  activeDayId: string;
  timer: RestTimerState | null;
  remainingSeconds: number;
  setActiveDay: (planId: string, dayId: string) => void;
  setActivePlan: (planId: string) => void;
  upsertPlan: (plan: WorkoutPlan, activate?: boolean) => void;
  updatePlanWeekSchedule: (
    planId: string,
    schedule: Record<WeekdayKey, string | "rest">
  ) => void;
  extendPlanDuration: (planId: string, addWeeks?: number) => void;
  updatePlanCycle: (
    planId: string,
    patch: { durationWeeks?: number; startedAt?: string }
  ) => void;
  deletePlan: (planId: string) => void;
  logSet: (
    entry: Omit<SetLog, "logId" | "timestamp" | "date" | "synced"> & {
      logId?: string;
      date?: string;
    }
  ) => SetLog;
  removeSetLog: (logId: string) => void;
  addBodyMetric: (
    metric: Omit<BodyMetric, "entryId" | "synced">
  ) => void;
  updateSyncConfig: (patch: Partial<SyncConfig>) => void;
  addCustomExercise: (ex: ExerciseDefinition) => void;
  syncNow: (opts?: {
    silent?: boolean;
    overrideConfig?: Partial<SyncConfig>;
  }) => Promise<{ ok: boolean; message: string }>;
  startRestTimer: (exerciseName: string, seconds: number) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  togglePauseRestTimer: () => void;
  dismissRestTimer: () => void;
  clearSyncFeedback: () => void;
}

const WorkoutStoreContext = createContext<WorkoutStoreContextValue | null>(
  null
);

function playTimerChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  } catch {
    // Ignore audio context blocks on silent/locked devices.
  }

  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate([120, 60, 120]);
    } catch {
      // Ignore unsupported vibration.
    }
  }
}

export function WorkoutStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<AppDatabaseState>(() =>
    createInitialState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [envAvailability, setEnvAvailability] = useState<EnvSyncAvailability>({
    serviceAccountConfigured: false,
    appsScriptEnvConfigured: false,
  });

  const [timer, setTimer] = useState<RestTimerState | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const timerDoneRef = useRef(false);

  const stateRef = useRef(state);
  stateRef.current = state;

  // Register Service Worker & hydrate offline state from IndexedDB
  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);

    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    let cancelled = false;
    Promise.all([loadDatabaseState(), checkServerSyncAvailability()]).then(
      ([loaded, avail]) => {
        if (cancelled) return;
        setState(loaded);
        setEnvAvailability(avail);
        setHydrated(true);
      }
    );

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      cancelled = true;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Persist every state change locally
  useEffect(() => {
    if (!hydrated) return;
    saveDatabaseState(state).catch(() => undefined);
  }, [state, hydrated]);

  // Accurate timestamp-based rest countdown
  useEffect(() => {
    if (!timer) {
      setRemainingSeconds(0);
      timerDoneRef.current = false;
      return;
    }

    const tick = () => {
      if (timer.pausedRemainingSec !== null) {
        setRemainingSeconds(timer.pausedRemainingSec);
        return;
      }
      const left = Math.max(0, Math.ceil((timer.endTimeMs - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left === 0 && !timerDoneRef.current) {
        timerDoneRef.current = true;
        if (stateRef.current.syncConfig.restSoundEnabled !== false) {
          playTimerChime();
        }
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [timer]);

  const remoteConfigured = useMemo(
    () => isRemoteSyncConfigured(state, envAvailability),
    [state, envAvailability]
  );

  const syncNow = useCallback(
    async (opts?: {
      silent?: boolean;
      overrideConfig?: Partial<SyncConfig>;
    }): Promise<{ ok: boolean; message: string }> => {
      const base = stateRef.current;
      const current = opts?.overrideConfig
        ? {
            ...base,
            syncConfig: {
              ...base.syncConfig,
              ...opts.overrideConfig,
            },
          }
        : base;
      if (!isRemoteSyncConfigured(current, envAvailability)) {
        const msg = "Configure sua planilha na aba Instinct para sincronizar.";
        if (!opts?.silent) setSyncError(msg);
        return { ok: false, message: msg };
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const msg =
          "Você está offline. Os treinos continuam salvos no aparelho e serão enviados quando voltar o sinal.";
        if (!opts?.silent) setSyncError(msg);
        return { ok: false, message: msg };
      }

      setIsSyncing(true);
      setSyncError(null);
      try {
        const result = await runBidirectionalSync(current);
        setState(result.nextState);
        const msg = `Conectado e sincronizado! ${result.pulledLogsCount} séries na base.`;
        if (!opts?.silent) setSyncMessage(msg);
        return { ok: true, message: msg };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Falha na sincronização.";
        if (!opts?.silent) setSyncError(msg);
        return { ok: false, message: msg };
      } finally {
        setIsSyncing(false);
      }
    },
    [envAvailability]
  );

  // Auto-flush outbox when connectivity returns
  useEffect(() => {
    if (!hydrated || !isOnline || !remoteConfigured) return;
    if (state.outbox.length > 0 && !isSyncing) {
      const t = window.setTimeout(() => {
        syncNow({ silent: true });
      }, 1500);
      return () => window.clearTimeout(t);
    }
  }, [hydrated, isOnline, remoteConfigured, state.outbox.length, isSyncing, syncNow]);

  const activePlan = useMemo(() => {
    return (
      state.plans.find((p) => p.isActive) ??
      state.plans[0] ??
      createInitialState().plans[0]
    );
  }, [state.plans]);

  const activeDayId = useMemo(() => {
    const remembered = state.activeDayByPlan[activePlan.id];
    if (remembered && activePlan.days.some((d) => d.id === remembered)) {
      return remembered;
    }
    const scheduledToday = getScheduledDayForDate(activePlan, getLocalDateStr());
    return scheduledToday?.id ?? activePlan.days[0]?.id ?? "";
  }, [activePlan, state.activeDayByPlan]);

  const setActiveDay = useCallback((planId: string, dayId: string) => {
    setState((prev) => ({
      ...prev,
      activeDayByPlan: {
        ...prev.activeDayByPlan,
        [planId]: dayId,
      },
    }));
  }, []);

  const setActivePlan = useCallback((planId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const changedPlans: WorkoutPlan[] = [];
      const updatedPlans = prev.plans.map((p) => {
        const shouldBeActive = p.id === planId;
        if (p.isActive !== shouldBeActive || shouldBeActive) {
          const nextPlan: WorkoutPlan = {
            ...p,
            isActive: shouldBeActive,
            updatedAt: now,
            startedAt: shouldBeActive ? p.startedAt ?? now : p.startedAt,
          };
          changedPlans.push(nextPlan);
          return nextPlan;
        }
        return p;
      });
      let nextOutbox = prev.outbox;
      for (const changed of changedPlans) {
        nextOutbox = appendOutbox(nextOutbox, {
          id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: now,
          type: "upsert_plan",
          payload: changed,
        });
      }
      return {
        ...prev,
        plans: updatedPlans,
        outbox: nextOutbox,
      };
    });
  }, []);

  const upsertPlan = useCallback((plan: WorkoutPlan, activate = true) => {
    const now = new Date().toISOString();
    const normalized: WorkoutPlan = {
      ...plan,
      isActive: activate ? true : plan.isActive,
      updatedAt: now,
      startedAt: plan.startedAt ?? now,
    };

    setState((prev) => {
      const deactivated: WorkoutPlan[] = [];
      const updatedExisting = prev.plans.map((p) => {
        if (p.id === normalized.id) return normalized;
        if (activate && p.isActive) {
          const off = { ...p, isActive: false, updatedAt: now };
          deactivated.push(off);
          return off;
        }
        return p;
      });
      const exists = prev.plans.some((p) => p.id === normalized.id);
      const nextPlans = exists
        ? updatedExisting
        : [normalized, ...updatedExisting];

      let nextOutbox = prev.outbox;
      for (const off of deactivated) {
        nextOutbox = appendOutbox(nextOutbox, {
          id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: now,
          type: "upsert_plan",
          payload: off,
        });
      }
      nextOutbox = appendOutbox(nextOutbox, {
        id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: now,
        type: "upsert_plan",
        payload: normalized,
      });

      return {
        ...prev,
        plans: nextPlans,
        outbox: nextOutbox,
      };
    });
  }, []);

  const updatePlanWeekSchedule = useCallback(
    (planId: string, schedule: Record<WeekdayKey, string | "rest">) => {
      const now = new Date().toISOString();
      setState((prev) => {
        let updatedTarget: WorkoutPlan | undefined;
        const nextPlans = prev.plans.map((p) => {
          if (p.id !== planId) return p;
          const nextDays = p.days.map((day) => {
            const weekdays = WEEKDAYS_ORDERED.filter(
              (w) => schedule[w.key] === day.id
            ).map((w) => w.key);
            return { ...day, weekdays };
          });
          updatedTarget = { ...p, updatedAt: now, days: nextDays };
          return updatedTarget;
        });

        return {
          ...prev,
          plans: nextPlans,
          outbox: updatedTarget
            ? appendOutbox(prev.outbox, {
                id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                createdAt: now,
                type: "upsert_plan",
                payload: updatedTarget,
              })
            : prev.outbox,
        };
      });
    },
    []
  );

  const updatePlanCycle = useCallback(
    (planId: string, patch: { durationWeeks?: number; startedAt?: string }) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        plans: prev.plans.map((p) =>
          p.id === planId
            ? {
                ...p,
                durationWeeks: patch.durationWeeks ?? p.durationWeeks,
                startedAt: patch.startedAt ?? p.startedAt,
                updatedAt: now,
              }
            : p
        ),
      }));
    },
    []
  );

  const extendPlanDuration = useCallback((planId: string, addWeeks = 2) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => {
        if (p.id !== planId) return p;
        const current = computePlanCycleStatus(p);
        const baseWeeks = Math.max(current.durationWeeks, current.actualWeek - 1);
        return {
          ...p,
          durationWeeks: baseWeeks + addWeeks,
          startedAt: p.startedAt ?? p.updatedAt,
          updatedAt: now,
        };
      }),
    }));
  }, []);

  const deletePlan = useCallback((planId: string) => {
    setState((prev) => {
      if (prev.plans.length <= 1) return prev;
      const filtered = prev.plans.filter((p) => p.id !== planId);
      if (!filtered.some((p) => p.isActive) && filtered[0]) {
        filtered[0] = { ...filtered[0], isActive: true };
      }
      return { ...prev, plans: filtered };
    });
  }, []);

  const logSet = useCallback(
    (
      entry: Omit<SetLog, "logId" | "timestamp" | "date" | "synced"> & {
        logId?: string;
        date?: string;
      }
    ): SetLog => {
      const now = new Date();
      const log: SetLog = {
        ...entry,
        logId:
          entry.logId ||
          `log-${getLocalDateStr(now)}-${entry.exerciseId}-s${entry.setNumber}-${Date.now().toString(36)}`,
        date: entry.date || getLocalDateStr(now),
        timestamp: now.toISOString(),
        synced: false,
      };

      setState((prev) => {
        const exists = prev.logs.some((l) => l.logId === log.logId);
        const nextLogs = exists
          ? prev.logs.map((l) => (l.logId === log.logId ? log : l))
          : [...prev.logs, log];
        return {
          ...prev,
          logs: nextLogs,
          outbox: appendOutbox(prev.outbox, {
            id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            createdAt: now.toISOString(),
            type: "upsert_sets",
            payload: [log],
          }),
        };
      });

      return log;
    },
    []
  );

  const removeSetLog = useCallback((logId: string) => {
    setState((prev) => ({
      ...prev,
      logs: prev.logs.filter((l) => l.logId !== logId),
      outbox: prev.outbox.filter(
        (op) =>
          op.type !== "upsert_sets" ||
          op.payload.every((s) => s.logId !== logId)
      ),
    }));
  }, []);

  const addBodyMetric = useCallback(
    (metric: Omit<BodyMetric, "entryId" | "synced">) => {
      const now = new Date().toISOString();
      const entry: BodyMetric = {
        ...metric,
        entryId: `metric-${metric.date}-${Date.now().toString(36)}`,
        synced: false,
      };
      setState((prev) => ({
        ...prev,
        metrics: [...prev.metrics, entry].sort((a, b) =>
          a.date.localeCompare(b.date)
        ),
        outbox: appendOutbox(prev.outbox, {
          id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: now,
          type: "upsert_metric",
          payload: entry,
        }),
      }));
    },
    []
  );

  const updateSyncConfig = useCallback((patch: Partial<SyncConfig>) => {
    setState((prev) => ({
      ...prev,
      syncConfig: {
        ...prev.syncConfig,
        ...patch,
      },
    }));
  }, []);

  const addCustomExercise = useCallback((ex: ExerciseDefinition) => {
    setState((prev) => ({
      ...prev,
      customExercises: [
        ex,
        ...prev.customExercises.filter((e) => e.id !== ex.id),
      ],
    }));
  }, []);

  const startRestTimer = useCallback((exerciseName: string, seconds: number) => {
    const safeSec = Math.max(10, Math.round(seconds));
    timerDoneRef.current = false;
    setTimer({
      exerciseName,
      totalSeconds: safeSec,
      endTimeMs: Date.now() + safeSec * 1000,
      pausedRemainingSec: null,
    });
    setRemainingSeconds(safeSec);
  }, []);

  const adjustRestTimer = useCallback((deltaSeconds: number) => {
    timerDoneRef.current = false;
    setTimer((prev) => {
      if (!prev) return null;
      if (prev.pausedRemainingSec !== null) {
        const nextPaused = Math.max(5, prev.pausedRemainingSec + deltaSeconds);
        return {
          ...prev,
          totalSeconds: Math.max(prev.totalSeconds, nextPaused),
          pausedRemainingSec: nextPaused,
        };
      }
      const nextEnd = Math.max(Date.now() + 5000, prev.endTimeMs + deltaSeconds * 1000);
      return {
        ...prev,
        totalSeconds: Math.max(prev.totalSeconds, Math.ceil((nextEnd - Date.now()) / 1000)),
        endTimeMs: nextEnd,
      };
    });
  }, []);

  const togglePauseRestTimer = useCallback(() => {
    setTimer((prev) => {
      if (!prev) return null;
      if (prev.pausedRemainingSec !== null) {
        return {
          ...prev,
          endTimeMs: Date.now() + prev.pausedRemainingSec * 1000,
          pausedRemainingSec: null,
        };
      }
      const left = Math.max(0, Math.ceil((prev.endTimeMs - Date.now()) / 1000));
      return {
        ...prev,
        pausedRemainingSec: left,
      };
    });
  }, []);

  const dismissRestTimer = useCallback(() => {
    setTimer(null);
    setRemainingSeconds(0);
  }, []);

  const clearSyncFeedback = useCallback(() => {
    setSyncMessage(null);
    setSyncError(null);
  }, []);

  const value: WorkoutStoreContextValue = {
    state,
    hydrated,
    isOnline,
    isSyncing,
    syncMessage,
    syncError,
    envAvailability,
    remoteConfigured,
    activePlan,
    activeDayId,
    timer,
    remainingSeconds,
    setActiveDay,
    setActivePlan,
    upsertPlan,
    updatePlanWeekSchedule,
    extendPlanDuration,
    updatePlanCycle,
    deletePlan,
    logSet,
    removeSetLog,
    addBodyMetric,
    updateSyncConfig,
    addCustomExercise,
    syncNow,
    startRestTimer,
    adjustRestTimer,
    togglePauseRestTimer,
    dismissRestTimer,
    clearSyncFeedback,
  };

  return (
    <WorkoutStoreContext.Provider value={value}>
      {children}
    </WorkoutStoreContext.Provider>
  );
}

export function useWorkoutStore() {
  const ctx = useContext(WorkoutStoreContext);
  if (!ctx) {
    throw new Error("useWorkoutStore must be used inside WorkoutStoreProvider");
  }
  return ctx;
}
