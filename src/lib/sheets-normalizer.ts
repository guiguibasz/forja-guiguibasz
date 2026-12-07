import { findExerciseMatch, slugifyId } from "@/data/exercises";
import { getLocalDateStr } from "@/lib/metrics";
import { planToSheetRows, sheetRowsToPlans } from "@/lib/plan-parser";
import type {
  BodyMetric,
  ExerciseDefinition,
  LogSource,
  SetLog,
  WorkoutPlan,
} from "@/types/workout";

export const SHEET_TABS = {
  PLANS: "Planos_Treino",
  LOGS: "Sessoes_Log",
  EXERCISES: "Exercicios_Base",
  METRICS: "Medidas_Evolucao",
} as const;

export const SHEET_HEADERS = {
  [SHEET_TABS.PLANS]: [
    "plan_id",
    "plan_name",
    "is_active",
    "day_id",
    "day_name",
    "day_order",
    "exercise_order",
    "exercise_id",
    "exercise_name",
    "muscle_group",
    "target_sets",
    "target_reps",
    "rest_seconds",
    "notes",
    "updated_at",
    "weekdays",
  ],
  [SHEET_TABS.LOGS]: [
    "log_id",
    "date",
    "timestamp",
    "source",
    "plan_id",
    "day_name",
    "exercise_id",
    "exercise_name",
    "set_number",
    "weight_kg",
    "reps",
    "rpe",
    "status",
    "notes",
  ],
  [SHEET_TABS.EXERCISES]: [
    "exercise_id",
    "name",
    "muscle_group",
    "equipment",
    "cues",
    "common_mistakes",
    "youtube_query",
  ],
  [SHEET_TABS.METRICS]: [
    "entry_id",
    "date",
    "weight_kg",
    "body_fat_pct",
    "waist_cm",
    "notes",
    "source",
  ],
};

/**
 * Parses numbers cleanly even when Google Sheets formats decimals with a Brazilian comma (e.g. "32,5").
 */
export function parseFlexibleNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (value === null || value === undefined) return 0;
  const cleaned = String(value)
    .trim()
    .replace(/\s*(kg|lbs?|reps?|cm|%)\s*$/i, "")
    .replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Normalizes date strings from Google Sheets (YYYY-MM-DD, DD/MM/YYYY, or ISO timestamps).
 */
export function normalizeSheetDate(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return getLocalDateStr();
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const brMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (brMatch) {
    const day = brMatch[1].padStart(2, "0");
    const month = brMatch[2].padStart(2, "0");
    const year = brMatch[3].length === 2 ? `20${brMatch[3]}` : brMatch[3];
    return `${year}-${month}-${day}`;
  }
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return getLocalDateStr(parsed);
  }
  return getLocalDateStr();
}

function normalizeSource(value: unknown, hadLogId: boolean): LogSource {
  const s = String(value ?? "").trim().toLowerCase();
  if (s === "instinct" || s === "whatsapp") return "instinct";
  if (s === "app") return "app";
  if (s === "manual") return "manual";
  return hadLogId ? "manual" : "instinct";
}

/**
 * Converts rows from the `Sessoes_Log` Google Sheet tab into typed SetLog items.
 * Handles partial rows written conversationally by Instinct (e.g. missing log_id or exercise_id).
 */
export function sheetRowsToSetLogs(
  rows: Record<string, unknown>[],
  customExercises: ExerciseDefinition[] = []
): SetLog[] {
  const result: SetLog[] = [];

  rows.forEach((row, index) => {
    const exerciseNameRaw = String(
      row.exercise_name ?? row.exercicio ?? ""
    ).trim();
    if (!exerciseNameRaw) return;

    const date = normalizeSheetDate(row.date ?? row.data);
    const rawLogId = String(row.log_id ?? "").trim();
    const matched = findExerciseMatch(
      String(row.exercise_id ?? "").trim() || exerciseNameRaw,
      customExercises
    );
    const exerciseId =
      String(row.exercise_id ?? "").trim() ||
      matched?.id ||
      slugifyId(exerciseNameRaw);
    const setNumber = Math.max(
      1,
      Math.round(parseFlexibleNumber(row.set_number ?? row.serie) || 1)
    );
    const weightKg = parseFlexibleNumber(row.weight_kg ?? row.carga);
    const reps = Math.max(
      0,
      Math.round(parseFlexibleNumber(row.reps ?? row.repeticoes))
    );
    const rpeVal = parseFlexibleNumber(row.rpe);
    const rpe = rpeVal > 0 ? Math.min(10, rpeVal) : undefined;
    const rawStatus = String(row.status ?? "done").trim().toLowerCase();
    const status = rawStatus === "skipped" ? "skipped" : "done";

    const logId =
      rawLogId ||
      `sheet-${date}-${exerciseId}-s${setNumber}-r${index + 2}`;
    const rawTs = String(row.timestamp ?? "").trim();
    const timestamp =
      rawTs && !Number.isNaN(new Date(rawTs).getTime())
        ? new Date(rawTs).toISOString()
        : `${date}T12:00:${String(index % 60).padStart(2, "0")}.000Z`;

    result.push({
      logId,
      date,
      timestamp,
      source: normalizeSource(row.source, Boolean(rawLogId)),
      planId: String(row.plan_id ?? "").trim() || "instinct-direct",
      dayName: String(row.day_name ?? "").trim() || "Treino",
      exerciseId,
      exerciseName: matched?.name ?? exerciseNameRaw,
      setNumber,
      weightKg,
      reps,
      rpe,
      status,
      notes: String(row.notes ?? "").trim() || undefined,
      synced: true,
    });
  });

  return result;
}

export function setLogToSheetRow(log: SetLog): Record<string, string | number> {
  return {
    log_id: log.logId,
    date: log.date,
    timestamp: log.timestamp,
    source: log.source,
    plan_id: log.planId,
    day_name: log.dayName,
    exercise_id: log.exerciseId,
    exercise_name: log.exerciseName,
    set_number: log.setNumber,
    weight_kg: log.weightKg,
    reps: log.reps,
    rpe: log.rpe ?? "",
    status: log.status,
    notes: log.notes ?? "",
  };
}

export function sheetRowsToBodyMetrics(
  rows: Record<string, unknown>[]
): BodyMetric[] {
  const result: BodyMetric[] = [];
  rows.forEach((row, index) => {
    const weight = parseFlexibleNumber(row.weight_kg ?? row.peso);
    const bf = parseFlexibleNumber(row.body_fat_pct ?? row.gordura);
    const waist = parseFlexibleNumber(row.waist_cm ?? row.cintura);
    if (!weight && !bf && !waist) return;

    const date = normalizeSheetDate(row.date ?? row.data);
    const rawId = String(row.entry_id ?? "").trim();
    result.push({
      entryId: rawId || `metric-${date}-${index + 2}`,
      date,
      weightKg: weight || undefined,
      bodyFatPct: bf || undefined,
      waistCm: waist || undefined,
      notes: String(row.notes ?? "").trim() || undefined,
      source: normalizeSource(row.source, Boolean(rawId)),
      synced: true,
    });
  });
  return result;
}

export function bodyMetricToSheetRow(
  m: BodyMetric
): Record<string, string | number> {
  return {
    entry_id: m.entryId,
    date: m.date,
    weight_kg: m.weightKg ?? "",
    body_fat_pct: m.bodyFatPct ?? "",
    waist_cm: m.waistCm ?? "",
    notes: m.notes ?? "",
    source: m.source,
  };
}

export function serializePushPayload(input: {
  sets?: SetLog[];
  plans?: WorkoutPlan[];
  metrics?: BodyMetric[];
}) {
  return {
    sets: (input.sets ?? []).map(setLogToSheetRow),
    plans: (input.plans ?? []).flatMap(planToSheetRows),
    metrics: (input.metrics ?? []).map(bodyMetricToSheetRow),
  };
}

export function deserializePullPayload(
  raw: {
    planRows?: Record<string, unknown>[];
    logRows?: Record<string, unknown>[];
    metricRows?: Record<string, unknown>[];
    spreadsheetUrl?: string;
  },
  customExercises: ExerciseDefinition[] = []
) {
  return {
    plans: sheetRowsToPlans(raw.planRows ?? [], customExercises),
    logs: sheetRowsToSetLogs(raw.logRows ?? [], customExercises),
    metrics: sheetRowsToBodyMetrics(raw.metricRows ?? []),
    spreadsheetUrl: raw.spreadsheetUrl,
  };
}
