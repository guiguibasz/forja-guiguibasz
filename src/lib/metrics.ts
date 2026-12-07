import { BASE_EXERCISES, findExerciseMatch, normalizeText } from "@/data/exercises";
import type {
  ExerciseDefinition,
  LogSource,
  MuscleGroup,
  SetLog,
  WorkoutPlan,
} from "@/types/workout";

export interface DailyExercisePoint {
  date: string;
  maxWeightKg: number;
  best1RM: number;
  totalVolumeKg: number;
  totalSets: number;
  totalReps: number;
  sources: LogSource[];
  sets: SetLog[];
}

export interface ExercisePR {
  exerciseId: string;
  exerciseName: string;
  maxWeightKg: number;
  maxWeightDate: string;
  best1RM: number;
  best1RMDate: string;
  totalSets: number;
}

/**
 * Formats a Date into local YYYY-MM-DD so late-night workouts in UTC-3
 * are recorded on the actual local calendar day.
 */
export function getLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Estimates 1-Repetition Maximum using the Epley formula.
 */
export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const raw = weightKg * (1 + Math.min(reps, 30) / 30);
  return Math.round(raw * 10) / 10;
}

/**
 * Resolves a log row to a canonical exerciseId so logs from Instinct
 * (which may omit exerciseId or vary casing) align with app exercise charts.
 */
export function resolveLogExerciseId(
  log: Pick<SetLog, "exerciseId" | "exerciseName">,
  extraExercises: ExerciseDefinition[] = []
): string {
  if (log.exerciseId && log.exerciseId.trim()) {
    return log.exerciseId.trim();
  }
  const match = findExerciseMatch(log.exerciseName, extraExercises);
  if (match) return match.id;
  return normalizeText(log.exerciseName).replace(/\s+/g, "-") || "exercicio";
}

/**
 * Aggregates set logs by date for a single exercise, sorted chronologically.
 */
export function computeExerciseHistory(
  logs: SetLog[],
  exerciseIdOrName: string,
  extraExercises: ExerciseDefinition[] = []
): DailyExercisePoint[] {
  const targetNorm = normalizeText(exerciseIdOrName);
  const matchedDef = findExerciseMatch(exerciseIdOrName, extraExercises);
  const canonicalId = matchedDef?.id ?? exerciseIdOrName;

  const filtered = logs.filter((log) => {
    if (log.status !== "done") return false;
    const logId = resolveLogExerciseId(log, extraExercises);
    if (logId === canonicalId || log.exerciseId === exerciseIdOrName) return true;
    const logNameNorm = normalizeText(log.exerciseName);
    if (logNameNorm && logNameNorm === targetNorm) return true;
    if (matchedDef && logNameNorm === normalizeText(matchedDef.name)) return true;
    return false;
  });

  const byDate = new Map<string, SetLog[]>();
  for (const log of filtered) {
    const existing = byDate.get(log.date) ?? [];
    existing.push(log);
    byDate.set(log.date, existing);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, daySets]) => {
      const sortedSets = [...daySets].sort((a, b) => a.setNumber - b.setNumber);
      let maxWeightKg = 0;
      let best1RM = 0;
      let totalVolumeKg = 0;
      let totalReps = 0;
      const sourceSet = new Set<LogSource>();

      for (const s of sortedSets) {
        sourceSet.add(s.source);
        if (s.weightKg > maxWeightKg) maxWeightKg = s.weightKg;
        const e1rm = estimate1RM(s.weightKg, s.reps);
        if (e1rm > best1RM) best1RM = e1rm;
        totalVolumeKg += s.weightKg * s.reps;
        totalReps += s.reps;
      }

      return {
        date,
        maxWeightKg: Math.round(maxWeightKg * 10) / 10,
        best1RM,
        totalVolumeKg: Math.round(totalVolumeKg),
        totalSets: sortedSets.length,
        totalReps,
        sources: Array.from(sourceSet),
        sets: sortedSets,
      };
    });
}

/**
 * Computes personal records across all logged exercises.
 */
export function computeAllExercisePRs(
  logs: SetLog[],
  extraExercises: ExerciseDefinition[] = []
): ExercisePR[] {
  const byExercise = new Map<string, { name: string; sets: SetLog[] }>();

  for (const log of logs) {
    if (log.status !== "done") continue;
    const id = resolveLogExerciseId(log, extraExercises);
    const entry = byExercise.get(id);
    if (entry) {
      entry.sets.push(log);
    } else {
      const def = findExerciseMatch(id, extraExercises);
      byExercise.set(id, {
        name: def?.name ?? log.exerciseName,
        sets: [log],
      });
    }
  }

  const prs: ExercisePR[] = [];
  for (const [exerciseId, { name, sets }] of byExercise.entries()) {
    let maxWeightKg = 0;
    let maxWeightDate = "";
    let best1RM = 0;
    let best1RMDate = "";

    for (const s of sets) {
      if (s.weightKg > maxWeightKg) {
        maxWeightKg = s.weightKg;
        maxWeightDate = s.date;
      }
      const e1rm = estimate1RM(s.weightKg, s.reps);
      if (e1rm > best1RM) {
        best1RM = e1rm;
        best1RMDate = s.date;
      }
    }

    prs.push({
      exerciseId,
      exerciseName: name,
      maxWeightKg: Math.round(maxWeightKg * 10) / 10,
      maxWeightDate,
      best1RM,
      best1RMDate,
      totalSets: sets.length,
    });
  }

  return prs.sort((a, b) => b.totalSets - a.totalSets);
}

/**
 * Computes summary training stats (sessions, weekly volume, muscle distribution).
 */
export function computeSummaryStats(
  logs: SetLog[],
  plans: WorkoutPlan[],
  referenceDate: Date = new Date()
) {
  const doneLogs = logs.filter((l) => l.status === "done");
  const distinctDates = Array.from(new Set(doneLogs.map((l) => l.date))).sort();

  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const sevenDaysAgo = new Date(refMidnight);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const sevenDaysAgoStr = getLocalDateStr(sevenDaysAgo);

  const thirtyDaysAgo = new Date(refMidnight);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  const thirtyDaysAgoStr = getLocalDateStr(thirtyDaysAgo);

  const weekDates = new Set<string>();
  let weekVolumeKg = 0;
  let monthVolumeKg = 0;
  let instinctSetsCount = 0;

  // Build quick lookup of muscle groups from plans + base library
  const muscleLookup = new Map<string, MuscleGroup>();
  for (const ex of BASE_EXERCISES) {
    muscleLookup.set(ex.id, ex.muscleGroup);
  }
  for (const plan of plans) {
    for (const day of plan.days) {
      for (const ex of day.exercises) {
        muscleLookup.set(ex.exerciseId, ex.muscleGroup);
      }
    }
  }

  const setsByMuscle = new Map<MuscleGroup, number>();

  for (const log of doneLogs) {
    const vol = log.weightKg * log.reps;
    if (log.date >= sevenDaysAgoStr) {
      weekDates.add(log.date);
      weekVolumeKg += vol;
    }
    if (log.date >= thirtyDaysAgoStr) {
      monthVolumeKg += vol;
      const muscle =
        muscleLookup.get(resolveLogExerciseId(log)) ?? "Outro";
      setsByMuscle.set(muscle, (setsByMuscle.get(muscle) ?? 0) + 1);
    }
    if (log.source === "instinct") {
      instinctSetsCount += 1;
    }
  }

  return {
    totalSessions: distinctDates.length,
    totalSets: doneLogs.length,
    sessionsLast7Days: weekDates.size,
    weekVolumeKg: Math.round(weekVolumeKg),
    monthVolumeKg: Math.round(monthVolumeKg),
    instinctSetsCount,
    lastWorkoutDate: distinctDates[distinctDates.length - 1] ?? null,
    setsByMuscle: Array.from(setsByMuscle.entries())
      .map(([muscle, sets]) => ({ muscle, sets }))
      .sort((a, b) => b.sets - a.sets),
  };
}
