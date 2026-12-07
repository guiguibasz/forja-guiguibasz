import {
  deserializePullPayload,
  serializePushPayload,
} from "@/lib/sheets-normalizer";
import { mergeBodyMetrics, mergePlans, mergeSetLogs } from "@/lib/storage";
import type {
  AppDatabaseState,
  BodyMetric,
  SetLog,
  WorkoutPlan,
} from "@/types/workout";

export interface EnvSyncAvailability {
  serviceAccountConfigured: boolean;
  appsScriptEnvConfigured: boolean;
}

export async function checkServerSyncAvailability(): Promise<EnvSyncAvailability> {
  try {
    const resp = await fetch("/api/sheets", { cache: "no-store" });
    if (!resp.ok) {
      return { serviceAccountConfigured: false, appsScriptEnvConfigured: false };
    }
    return (await resp.json()) as EnvSyncAvailability;
  } catch {
    return { serviceAccountConfigured: false, appsScriptEnvConfigured: false };
  }
}

export function isRemoteSyncConfigured(
  state: AppDatabaseState,
  envAvail?: EnvSyncAvailability
): boolean {
  if (state.syncConfig.appsScriptUrl?.trim()) return true;
  if (envAvail?.appsScriptEnvConfigured || envAvail?.serviceAccountConfigured) {
    return true;
  }
  return state.syncConfig.mode !== "local";
}

export interface SyncRunResult {
  nextState: AppDatabaseState;
  pulledLogsCount: number;
  pulledPlansCount: number;
  pushedOpsCount: number;
}

/**
 * Pushes any queued offline operations to Google Sheets and pulls fresh rows
 * (including logs written conversationally by Instinct via WhatsApp).
 */
export async function runBidirectionalSync(
  state: AppDatabaseState
): Promise<SyncRunResult> {
  const { appsScriptUrl, appsScriptToken } = state.syncConfig;
  const outboxIds = new Set(state.outbox.map((op) => op.id));

  const setsMap = new Map<string, SetLog>();
  const plansMap = new Map<string, WorkoutPlan>();
  const metricsMap = new Map<string, BodyMetric>();

  for (const op of state.outbox) {
    if (op.type === "upsert_sets") {
      for (const s of op.payload) setsMap.set(s.logId, s);
    } else if (op.type === "upsert_plan") {
      plansMap.set(op.payload.id, op.payload);
    } else if (op.type === "upsert_metric") {
      metricsMap.set(op.payload.entryId, op.payload);
    }
  }

  if (state.outbox.length > 0) {
    const pushPayload = serializePushPayload({
      sets: Array.from(setsMap.values()),
      plans: Array.from(plansMap.values()),
      metrics: Array.from(metricsMap.values()),
    });

    const pushResp = await fetch("/api/sheets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "push",
        appsScriptUrl,
        appsScriptToken,
        payload: pushPayload,
      }),
    });

    const pushJson = (await pushResp.json()) as { error?: string };
    if (!pushResp.ok || pushJson.error) {
      throw new Error(pushJson.error || "Falha ao enviar dados para a planilha.");
    }
  }

  const pullResp = await fetch("/api/sheets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "pull",
      appsScriptUrl,
      appsScriptToken,
    }),
  });

  const pullJson = (await pullResp.json()) as {
    error?: string;
    planRows?: Record<string, unknown>[];
    logRows?: Record<string, unknown>[];
    metricRows?: Record<string, unknown>[];
    spreadsheetUrl?: string;
  };

  if (!pullResp.ok || pullJson.error) {
    throw new Error(pullJson.error || "Falha ao ler dados da planilha.");
  }

  const pulled = deserializePullPayload(pullJson, state.customExercises);
  const syncedLocalLogs = state.logs.map((l) =>
    setsMap.has(l.logId) ? { ...l, synced: true } : l
  );
  const syncedLocalMetrics = state.metrics.map((m) =>
    metricsMap.has(m.entryId) ? { ...m, synced: true } : m
  );

  const nextState: AppDatabaseState = {
    ...state,
    plans: mergePlans(state.plans, pulled.plans),
    logs: mergeSetLogs(syncedLocalLogs, pulled.logs),
    metrics: mergeBodyMetrics(syncedLocalMetrics, pulled.metrics),
    outbox: state.outbox.filter((op) => !outboxIds.has(op.id)),
    syncConfig: {
      ...state.syncConfig,
      mode: appsScriptUrl?.trim() ? "apps_script" : state.syncConfig.mode,
      sheetUrl: pulled.spreadsheetUrl || state.syncConfig.sheetUrl,
      lastSyncedAt: new Date().toISOString(),
    },
  };

  return {
    nextState,
    pulledLogsCount: pulled.logs.length,
    pulledPlansCount: pulled.plans.length,
    pushedOpsCount: outboxIds.size,
  };
}
