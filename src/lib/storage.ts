import { STARTER_PLANS } from "@/data/starter-plans";
import type {
  AppDatabaseState,
  BodyMetric,
  OutboxOperation,
  SetLog,
  WorkoutPlan,
} from "@/types/workout";

const DB_NAME = "forja-treino-db";
const DB_VERSION = 1;
const STORE_NAME = "app_state";
const ROOT_KEY = "root";
const FALLBACK_LS_KEY = "forja-treino-state-v1";

export function createInitialState(): AppDatabaseState {
  return {
    plans: STARTER_PLANS.map((p) => ({
      ...p,
      days: p.days.map((d) => ({
        ...d,
        exercises: d.exercises.map((e) => ({ ...e })),
      })),
    })),
    logs: [],
    metrics: [],
    customExercises: [],
    syncConfig: {
      mode: "local",
      autoRestTimer: true,
      restSoundEnabled: true,
    },
    outbox: [],
    activeDayByPlan: {},
  };
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function backfillStarterWeekdays(plans: WorkoutPlan[]): WorkoutPlan[] {
  const starterById = new Map(STARTER_PLANS.map((s) => [s.id, s]));
  return plans.map((plan) => {
    const starter = starterById.get(plan.id);
    if (!starter) return plan;
    const hasAnyWeekdays = plan.days.some(
      (d) => d.weekdays && d.weekdays.length > 0
    );
    if (hasAnyWeekdays) return plan;
    return {
      ...plan,
      days: plan.days.map((day) => {
        const starterDay = starter.days.find((sd) => sd.id === day.id);
        return starterDay?.weekdays
          ? { ...day, weekdays: [...starterDay.weekdays] }
          : day;
      }),
    };
  });
}

function mergeWithDefaults(partial: Partial<AppDatabaseState> | null): AppDatabaseState {
  const initial = createInitialState();
  if (!partial) return initial;

  const plans =
    partial.plans && partial.plans.length > 0
      ? backfillStarterWeekdays(partial.plans)
      : initial.plans;

  return {
    plans,
    logs: Array.isArray(partial.logs) ? partial.logs : [],
    metrics: Array.isArray(partial.metrics) ? partial.metrics : [],
    customExercises: Array.isArray(partial.customExercises)
      ? partial.customExercises
      : [],
    syncConfig: {
      ...initial.syncConfig,
      ...(partial.syncConfig ?? {}),
    },
    outbox: Array.isArray(partial.outbox) ? partial.outbox : [],
    activeDayByPlan: partial.activeDayByPlan ?? {},
  };
}

/**
 * Loads the persisted offline-first workout state from IndexedDB
 * (falling back to localStorage when IndexedDB is restricted).
 */
export async function loadDatabaseState(): Promise<AppDatabaseState> {
  const db = await openDatabase();
  if (db) {
    const stored = await new Promise<Partial<AppDatabaseState> | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(ROOT_KEY);
        req.onsuccess = () =>
          resolve((req.result as Partial<AppDatabaseState>) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    db.close();
    if (stored) return mergeWithDefaults(stored);
  }

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(FALLBACK_LS_KEY);
      if (raw) {
        return mergeWithDefaults(JSON.parse(raw) as Partial<AppDatabaseState>);
      }
    } catch {
      // Ignore storage access errors in private browsing.
    }
  }

  return createInitialState();
}

/**
 * Saves the entire app state to IndexedDB + localStorage mirror.
 */
export async function saveDatabaseState(state: AppDatabaseState): Promise<void> {
  const db = await openDatabase();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        store.put(state, ROOT_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors on fallback mirror.
    }
  }
}

/**
 * Merges remote Google Sheets logs with local logs without losing unsynced offline entries.
 */
export function mergeSetLogs(localLogs: SetLog[], remoteLogs: SetLog[]): SetLog[] {
  const map = new Map<string, SetLog>();

  for (const log of remoteLogs) {
    map.set(log.logId, { ...log, synced: true });
  }

  for (const log of localLogs) {
    const existing = map.get(log.logId);
    // Keep unsynced local writes over remote copy; otherwise prefer fresher timestamp.
    if (!existing || log.synced === false || log.timestamp > existing.timestamp) {
      map.set(log.logId, log);
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );
}

/**
 * Merges remote workout plans from Google Sheets while keeping local starter plans intact.
 */
export function mergePlans(
  localPlans: WorkoutPlan[],
  remotePlans: WorkoutPlan[]
): WorkoutPlan[] {
  if (remotePlans.length === 0) return localPlans;

  const byId = new Map<string, WorkoutPlan>();
  for (const p of localPlans) {
    byId.set(p.id, p);
  }
  for (const remote of remotePlans) {
    const local = byId.get(remote.id);
    if (!local || remote.updatedAt >= local.updatedAt) {
      byId.set(remote.id, {
        ...remote,
        startedAt: local?.startedAt ?? remote.startedAt ?? remote.updatedAt,
        durationWeeks: local?.durationWeeks ?? remote.durationWeeks,
      });
    }
  }

  const merged = Array.from(byId.values());
  const activeCandidates = merged.filter((p) => p.isActive);
  if (activeCandidates.length > 0) {
    const winner = [...activeCandidates].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    )[0];
    return merged.map((p) => ({
      ...p,
      isActive: p.id === winner.id,
    }));
  }

  return merged.map((p, idx) => ({ ...p, isActive: idx === 0 }));
}

export function mergeBodyMetrics(
  localMetrics: BodyMetric[],
  remoteMetrics: BodyMetric[]
): BodyMetric[] {
  const byId = new Map<string, BodyMetric>();
  for (const m of remoteMetrics) {
    byId.set(m.entryId, { ...m, synced: true });
  }
  for (const m of localMetrics) {
    if (!byId.has(m.entryId) || m.synced === false) {
      byId.set(m.entryId, m);
    }
  }
  return Array.from(byId.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function appendOutbox(
  outbox: OutboxOperation[],
  op: OutboxOperation
): OutboxOperation[] {
  return [...outbox, op];
}
