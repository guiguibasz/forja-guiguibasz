export type MuscleGroup =
  | "Peito"
  | "Costas"
  | "Ombros"
  | "Bíceps"
  | "Tríceps"
  | "Quadríceps"
  | "Posterior"
  | "Glúteos"
  | "Panturrilha"
  | "Core"
  | "Cardio"
  | "Outro";

export interface ExerciseDefinition {
  id: string;
  name: string;
  aliases?: string[];
  muscleGroup: MuscleGroup;
  equipment: string;
  cues: string[];
  commonMistakes: string[];
  youtubeQuery: string;
}

export interface PlanExercise {
  exerciseId: string;
  name: string;
  muscleGroup: MuscleGroup;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
  notes?: string;
}

export type WeekdayKey = "dom" | "seg" | "ter" | "qua" | "qui" | "sex" | "sab";

export interface WorkoutDay {
  id: string;
  name: string;
  order: number;
  focus?: string;
  /** Optional assigned weekdays for calendar scheduling (e.g. ["seg", "qui"]) */
  weekdays?: WeekdayKey[];
  exercises: PlanExercise[];
}

export type PlanSource = "starter" | "imported" | "instinct" | "custom";

export interface WorkoutPlan {
  id: string;
  name: string;
  description?: string;
  source: PlanSource;
  isActive: boolean;
  updatedAt: string;
  /** ISO date/timestamp when the current training block began */
  startedAt?: string;
  /** Planned block duration in weeks (e.g. 6 or 8) */
  durationWeeks?: number;
  days: WorkoutDay[];
}

export type LogSource = "app" | "instinct" | "manual";

export interface SetLog {
  logId: string;
  /** Local date formatted as YYYY-MM-DD */
  date: string;
  /** ISO 8601 timestamp */
  timestamp: string;
  source: LogSource;
  planId: string;
  dayName: string;
  exerciseId: string;
  exerciseName: string;
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe?: number;
  status: "done" | "skipped";
  notes?: string;
  synced?: boolean;
}

export interface BodyMetric {
  entryId: string;
  date: string;
  weightKg?: number;
  bodyFatPct?: number;
  waistCm?: number;
  notes?: string;
  source: LogSource;
  synced?: boolean;
}

export type SyncMode = "local" | "apps_script" | "service_account";

export interface SyncConfig {
  mode: SyncMode;
  appsScriptUrl?: string;
  appsScriptToken?: string;
  sheetUrl?: string;
  githubRepoUrl?: string;
  lastSyncedAt?: string;
  autoRestTimer?: boolean;
  restSoundEnabled?: boolean;
}

export type OutboxOperation =
  | {
      id: string;
      createdAt: string;
      type: "upsert_sets";
      payload: SetLog[];
    }
  | {
      id: string;
      createdAt: string;
      type: "upsert_plan";
      payload: WorkoutPlan;
    }
  | {
      id: string;
      createdAt: string;
      type: "upsert_metric";
      payload: BodyMetric;
    };

export interface AppDatabaseState {
  plans: WorkoutPlan[];
  logs: SetLog[];
  metrics: BodyMetric[];
  customExercises: ExerciseDefinition[];
  syncConfig: SyncConfig;
  outbox: OutboxOperation[];
  activeDayByPlan: Record<string, string>;
}
