import {
  findExerciseMatch,
  inferMuscleGroup,
  slugifyId,
} from "@/data/exercises";
import {
  inferDurationWeeksFromText,
  parseWeekdaysList,
} from "@/lib/schedule";
import type {
  ExerciseDefinition,
  MuscleGroup,
  PlanExercise,
  WorkoutDay,
  WorkoutPlan,
} from "@/types/workout";

export interface PlanParseResult {
  plan: WorkoutPlan;
  formatDetected: "json" | "csv" | "markdown";
  warnings: string[];
}

export type SheetPlanRow = {
  plan_id: string;
  plan_name: string;
  is_active: string;
  day_id: string;
  day_name: string;
  day_order: number;
  exercise_order: number;
  exercise_id: string;
  exercise_name: string;
  muscle_group: string;
  target_sets: number;
  target_reps: string;
  rest_seconds: number;
  notes: string;
  updated_at: string;
  weekdays: string;
};

/**
 * Ready-to-copy prompt for the user's AI training coach or Instinct.
 * Produces clean JSON directly importable into Forja or Google Sheets.
 */
export const AI_AGENT_PLAN_PROMPT = `Crie minha ficha de treino personalizada e responda APENAS com um JSON válido neste formato exato para eu importar no meu app de treino:

\`\`\`json
{
  "name": "Nome do Meu Plano (ex: Hipertrofia ABCD)",
  "description": "Objetivo e observações gerais do mesociclo",
  "durationWeeks": 6,
  "days": [
    {
      "name": "Treino A · Peito e Tríceps",
      "focus": "Empurrar",
      "weekdays": ["seg", "qui"],
      "exercises": [
        {
          "name": "Supino Reto Barra",
          "muscleGroup": "Peito",
          "targetSets": 4,
          "targetReps": "6-8",
          "restSeconds": 120,
          "notes": "2 reps na reserva"
        }
      ]
    }
  ]
}
\`\`\`

Regras:
- Nomes de exercícios em português claro.
- muscleGroup deve ser um de: Peito, Costas, Ombros, Bíceps, Tríceps, Quadríceps, Posterior, Glúteos, Panturrilha, Core, Cardio, Outro.
- durationWeeks: número inteiro obrigatório indicando quantas semanas dura este bloco (ex: 6 ou 8) para o app avisar quando estiver perto de vencer.
- weekdays (opcional) usa chaves: "seg", "ter", "qua", "qui", "sex", "sab", "dom".
- restSeconds em segundos (ex: 60, 90, 120, 150).`;

function buildPlanExercise(
  input: {
    exerciseId?: string;
    name: string;
    muscleGroup?: string;
    targetSets?: number;
    targetReps?: string;
    restSeconds?: number;
    notes?: string;
  },
  customExercises: ExerciseDefinition[] = []
): PlanExercise {
  const cleanName = input.name.trim();
  const matched = findExerciseMatch(
    input.exerciseId || cleanName,
    customExercises
  );
  const muscleGroup =
    (input.muscleGroup as MuscleGroup) ||
    matched?.muscleGroup ||
    inferMuscleGroup(cleanName);

  return {
    exerciseId: input.exerciseId?.trim() || matched?.id || slugifyId(cleanName),
    name: cleanName || matched?.name || "Exercício",
    muscleGroup,
    targetSets: Math.max(1, Math.min(20, Number(input.targetSets) || 3)),
    targetReps: (input.targetReps || "8-12").toString().trim(),
    restSeconds: Math.max(15, Math.min(600, Number(input.restSeconds) || 90)),
    notes: input.notes?.trim() || undefined,
  };
}

function stripJsonCodeFences(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : raw).trim();
}

function parseJsonPlan(
  raw: string,
  customExercises: ExerciseDefinition[]
): PlanParseResult | null {
  const candidate = stripJsonCodeFences(raw);
  if (!candidate.startsWith("{") && !candidate.startsWith("[")) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    return null;
  }

  const obj = Array.isArray(parsed)
    ? { name: "Ficha Importada (IA)", days: parsed }
    : (parsed as Record<string, unknown>);

  const rawDays = Array.isArray(obj.days) ? obj.days : null;
  if (!rawDays || rawDays.length === 0) {
    throw new Error(
      "O JSON foi reconhecido, mas precisa ter um array 'days' com pelo menos 1 treino."
    );
  }

  const now = new Date().toISOString();
  const planName =
    typeof obj.name === "string" && obj.name.trim()
      ? obj.name.trim()
      : "Ficha Personalizada (IA)";
  const planId =
    typeof obj.id === "string" && obj.id.trim()
      ? slugifyId(obj.id)
      : `plan-${slugifyId(planName)}-${Date.now().toString(36)}`;

  const warnings: string[] = [];
  const days: WorkoutDay[] = rawDays.map((rawDay, dayIdx) => {
    const d = rawDay as Record<string, unknown>;
    const dayName =
      typeof d.name === "string" && d.name.trim()
        ? d.name.trim()
        : `Treino ${String.fromCharCode(65 + dayIdx)}`;
    const rawExercises = Array.isArray(d.exercises) ? d.exercises : [];
    if (rawExercises.length === 0) {
      warnings.push(`"${dayName}" está sem exercícios.`);
    }

    const exercises: PlanExercise[] = rawExercises.map((rawEx) => {
      const ex = rawEx as Record<string, unknown>;
      const exName =
        (typeof ex.name === "string" && ex.name) ||
        (typeof ex.exerciseName === "string" && ex.exerciseName) ||
        (typeof ex.exercise === "string" && ex.exercise) ||
        "Exercício";
      return buildPlanExercise(
        {
          exerciseId:
            typeof ex.exerciseId === "string"
              ? ex.exerciseId
              : typeof ex.id === "string"
                ? ex.id
                : undefined,
          name: exName,
          muscleGroup:
            typeof ex.muscleGroup === "string" ? ex.muscleGroup : undefined,
          targetSets: Number(ex.targetSets ?? ex.sets ?? 3),
          targetReps:
            ex.targetReps !== undefined
              ? String(ex.targetReps)
              : ex.reps !== undefined
                ? String(ex.reps)
                : "8-12",
          restSeconds: Number(ex.restSeconds ?? ex.rest ?? 90),
          notes: typeof ex.notes === "string" ? ex.notes : undefined,
        },
        customExercises
      );
    });

    const parsedWeekdays = parseWeekdaysList(d.weekdays);

    return {
      id:
        typeof d.id === "string" && d.id.trim()
          ? slugifyId(d.id)
          : `${planId}-day-${dayIdx + 1}`,
      name: dayName,
      order: Number(d.order) || dayIdx + 1,
      focus: typeof d.focus === "string" ? d.focus : undefined,
      weekdays: parsedWeekdays.length > 0 ? parsedWeekdays : undefined,
      exercises,
    };
  });

  const description =
    typeof obj.description === "string" ? obj.description : undefined;
  const durationWeeks =
    Number(obj.durationWeeks) > 0
      ? Math.round(Number(obj.durationWeeks))
      : inferDurationWeeksFromText(description);

  return {
    plan: {
      id: planId,
      name: planName,
      description,
      source: "imported",
      isActive: true,
      updatedAt: now,
      startedAt: now,
      durationWeeks,
      days,
    },
    formatDetected: "json",
    warnings,
  };
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvPlan(
  raw: string,
  customExercises: ExerciseDefinition[]
): PlanParseResult | null {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  const first = lines[0].toLowerCase();
  const delimiter = first.includes("\t")
    ? "\t"
    : first.includes(";")
      ? ";"
      : first.includes(",")
        ? ","
        : null;
  if (!delimiter) return null;

  const headers = splitCsvLine(lines[0], delimiter).map((h) =>
    h.toLowerCase().trim()
  );
  const hasPlanHeader =
    headers.includes("exercise_name") ||
    headers.includes("exercicio") ||
    headers.includes("day_name");
  if (!hasPlanHeader) return null;

  const colIndex = (names: string[]) =>
    names.map((n) => headers.indexOf(n)).find((idx) => idx >= 0) ?? -1;

  const idxPlanName = colIndex(["plan_name", "plano"]);
  const idxDayName = colIndex(["day_name", "treino", "dia"]);
  const idxExName = colIndex(["exercise_name", "exercicio", "nome"]);
  const idxExId = colIndex(["exercise_id"]);
  const idxMuscle = colIndex(["muscle_group", "grupo"]);
  const idxSets = colIndex(["target_sets", "series", "sets"]);
  const idxReps = colIndex(["target_reps", "reps", "repeticoes"]);
  const idxRest = colIndex(["rest_seconds", "descanso", "rest"]);
  const idxNotes = colIndex(["notes", "obs", "observacoes"]);
  const idxWeekdays = colIndex(["weekdays", "dias", "agenda"]);

  if (idxExName < 0) return null;

  let planName = "Ficha Importada (Planilha)";
  const daysMap = new Map<string, PlanExercise[]>();
  const dayWeekdaysMap = new Map<string, ReturnType<typeof parseWeekdaysList>>();
  const warnings: string[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i], delimiter);
    const exName = cols[idxExName]?.trim();
    if (!exName) continue;

    if (idxPlanName >= 0 && cols[idxPlanName]?.trim()) {
      planName = cols[idxPlanName].trim();
    }
    const dayName =
      (idxDayName >= 0 && cols[idxDayName]?.trim()) || "Treino A";
    if (idxWeekdays >= 0 && cols[idxWeekdays]?.trim() && !dayWeekdaysMap.has(dayName)) {
      const wd = parseWeekdaysList(cols[idxWeekdays]);
      if (wd.length > 0) dayWeekdaysMap.set(dayName, wd);
    }
    const list = daysMap.get(dayName) ?? [];
    list.push(
      buildPlanExercise(
        {
          exerciseId: idxExId >= 0 ? cols[idxExId] : undefined,
          name: exName,
          muscleGroup: idxMuscle >= 0 ? cols[idxMuscle] : undefined,
          targetSets: idxSets >= 0 ? Number(cols[idxSets]) : 3,
          targetReps: idxReps >= 0 ? cols[idxReps] : "8-12",
          restSeconds: idxRest >= 0 ? Number(cols[idxRest]) : 90,
          notes: idxNotes >= 0 ? cols[idxNotes] : undefined,
        },
        customExercises
      )
    );
    daysMap.set(dayName, list);
  }

  if (daysMap.size === 0) {
    throw new Error("Nenhum exercício válido encontrado no CSV/TSV.");
  }

  const planId = `plan-${slugifyId(planName)}-${Date.now().toString(36)}`;
  const days: WorkoutDay[] = Array.from(daysMap.entries()).map(
    ([dayName, exercises], idx) => ({
      id: `${planId}-day-${idx + 1}`,
      name: dayName,
      order: idx + 1,
      weekdays: dayWeekdaysMap.get(dayName),
      exercises,
    })
  );

  return {
    plan: {
      id: planId,
      name: planName,
      source: "imported",
      isActive: true,
      updatedAt: new Date().toISOString(),
      days,
    },
    formatDetected: "csv",
    warnings,
  };
}

function parseDurationToSeconds(text: string): number | undefined {
  const minSec = text.match(/(\d+)\s*m(?:in)?\s*(\d+)?\s*s?/i);
  if (minSec) {
    const mins = Number(minSec[1] || 0);
    const secs = Number(minSec[2] || 0);
    return mins * 60 + secs;
  }
  const secOnly = text.match(/(\d{2,3})\s*(?:s|seg|segundos)\b/i);
  if (secOnly) return Number(secOnly[1]);
  return undefined;
}

function parseMarkdownPlan(
  raw: string,
  customExercises: ExerciseDefinition[]
): PlanParseResult {
  const lines = raw.split(/\r?\n/);
  let planName = "Ficha Importada";
  const days: WorkoutDay[] = [];
  let currentDay: WorkoutDay | null = null;
  const warnings: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Top-level title: `# Meu Plano`
    if (/^#\s+/.test(line) && !/^##/.test(line) && days.length === 0 && !currentDay) {
      planName = line.replace(/^#\s+/, "").trim();
      continue;
    }

    // Day heading: `## Treino A ...`, `Treino B - Costas`, `Dia 1:`
    const isMarkdownHeader = /^#{2,3}\s+/.test(line);
    const isDayPrefix = /^(?:treino|dia|upper|lower|push|pull|legs|full\s*body)\b/i.test(
      line.replace(/^[-*•]\s*/, "")
    );

    if (isMarkdownHeader || (isDayPrefix && !/\d+\s*[xX×]\s*\d+/.test(line))) {
      const cleanDayTitle = line
        .replace(/^#{1,4}\s+/, "")
        .replace(/:\s*$/, "")
        .trim();
      const parsedWeekdays = parseWeekdaysList(cleanDayTitle);
      currentDay = {
        id: `day-${days.length + 1}-${slugifyId(cleanDayTitle)}`,
        name: cleanDayTitle,
        order: days.length + 1,
        weekdays: parsedWeekdays.length > 0 ? parsedWeekdays : undefined,
        exercises: [],
      };
      days.push(currentDay);
      continue;
    }

    // Exercise line (bullet, numbered, or plain text with sets x reps)
    const stripped = line.replace(/^(?:[-*•]+|\d+[.)])\s*/, "").trim();
    if (!stripped) continue;

    if (!currentDay) {
      currentDay = {
        id: "day-1-treino-a",
        name: "Treino A",
        order: 1,
        exercises: [],
      };
      days.push(currentDay);
    }

    // Extract notes in parentheses or after `|`
    let notes: string | undefined;
    let restSeconds = 90;
    let workingText = stripped;

    const pipeParts = workingText.split("|");
    if (pipeParts.length > 1) {
      workingText = pipeParts[0].trim();
      const tail = pipeParts.slice(1).join(" ").trim();
      const parsedRest = parseDurationToSeconds(tail);
      if (parsedRest) restSeconds = parsedRest;
      notes = tail;
    }

    const parenMatches = workingText.match(/\(([^)]+)\)/g);
    if (parenMatches) {
      for (const match of parenMatches) {
        const inner = match.slice(1, -1);
        const parsedRest = parseDurationToSeconds(inner);
        if (parsedRest) {
          restSeconds = parsedRest;
        } else {
          notes = notes ? `${notes}; ${inner}` : inner;
        }
        workingText = workingText.replace(match, "").trim();
      }
    }

    // Match `4x8-10` or `4 x 12` or `3 séries de 10-12`
    let targetSets = 3;
    let targetReps = "8-12";
    const setRepMatch = workingText.match(
      /(?::|-)?\s*(\d{1,2})\s*[xX×]\s*(\d+(?:\s*[-–a]\s*\d+)?s?)\b/
    );
    if (setRepMatch) {
      targetSets = Number(setRepMatch[1]);
      targetReps = setRepMatch[2].replace(/\s+/g, "");
      workingText = workingText.slice(0, setRepMatch.index).trim();
    } else {
      const restInline = parseDurationToSeconds(workingText);
      if (restInline) restSeconds = restInline;
    }

    const exName = workingText.replace(/[:\-–\s]+$/, "").trim();
    if (!exName) {
      warnings.push(`Linha ignorada sem nome de exercício: "${line}"`);
      continue;
    }

    currentDay.exercises.push(
      buildPlanExercise(
        {
          name: exName,
          targetSets,
          targetReps,
          restSeconds,
          notes,
        },
        customExercises
      )
    );
  }

  const nonEmptyDays = days.filter((d) => d.exercises.length > 0);
  if (nonEmptyDays.length === 0) {
    throw new Error(
      "Não foi possível identificar treinos/exercícios. Cole um JSON, CSV ou lista como 'Treino A' e '- Supino Reto: 4x8-10'."
    );
  }

  const planId = `plan-${slugifyId(planName)}-${Date.now().toString(36)}`;
  return {
    plan: {
      id: planId,
      name: planName,
      source: "imported",
      isActive: true,
      updatedAt: new Date().toISOString(),
      days: nonEmptyDays.map((d, idx) => ({
        ...d,
        id: `${planId}-day-${idx + 1}`,
        order: idx + 1,
      })),
    },
    formatDetected: "markdown",
    warnings,
  };
}

/**
 * Parses a workout plan from JSON, CSV/TSV, or natural Markdown/text lists
 * generated by an AI coaching agent or Instinct.
 */
export function parseWorkoutPlanInput(
  rawInput: string,
  customExercises: ExerciseDefinition[] = []
): PlanParseResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("Cole o conteúdo da ficha (JSON, texto/Markdown ou CSV).");
  }

  const jsonResult = parseJsonPlan(trimmed, customExercises);
  if (jsonResult) return jsonResult;

  const csvResult = parseCsvPlan(trimmed, customExercises);
  if (csvResult) return csvResult;

  return parseMarkdownPlan(trimmed, customExercises);
}

/**
 * Converts a WorkoutPlan to flat tabular rows matching the Google Sheet `Planos_Treino` tab.
 */
export function planToSheetRows(plan: WorkoutPlan): SheetPlanRow[] {
  const rows: SheetPlanRow[] = [];
  for (const day of plan.days) {
    day.exercises.forEach((ex, index) => {
      rows.push({
        plan_id: plan.id,
        plan_name: plan.name,
        is_active: plan.isActive ? "TRUE" : "FALSE",
        day_id: day.id,
        day_name: day.name,
        day_order: day.order,
        exercise_order: index + 1,
        exercise_id: ex.exerciseId,
        exercise_name: ex.name,
        muscle_group: ex.muscleGroup,
        target_sets: ex.targetSets,
        target_reps: ex.targetReps,
        rest_seconds: ex.restSeconds,
        notes: ex.notes ?? "",
        updated_at: plan.updatedAt,
        weekdays: (day.weekdays ?? []).join(","),
      });
    });
  }
  return rows;
}

/**
 * Reconstructs WorkoutPlan objects from flat `Planos_Treino` Google Sheet rows.
 */
export function sheetRowsToPlans(
  rows: Array<SheetPlanRow | Record<string, unknown>>,
  customExercises: ExerciseDefinition[] = []
): WorkoutPlan[] {
  const planMap = new Map<
    string,
    {
      id: string;
      name: string;
      isActive: boolean;
      updatedAt: string;
      days: Map<string, { id: string; name: string; order: number; weekdays?: ReturnType<typeof parseWeekdaysList>; exercises: Array<{ order: number; ex: PlanExercise }> }>;
    }
  >();

  for (const row of rows) {
    const planId = String(row.plan_id ?? "").trim();
    const exName = String(row.exercise_name ?? "").trim();
    if (!planId || !exName) continue;

    const planName = String(row.plan_name ?? planId).trim();
    const isActiveVal = String(row.is_active ?? "").toLowerCase();
    const isActive = isActiveVal === "true" || isActiveVal === "1" || isActiveVal === "sim";
    const updatedAt = String(row.updated_at ?? new Date().toISOString());

    let planEntry = planMap.get(planId);
    if (!planEntry) {
      planEntry = {
        id: planId,
        name: planName,
        isActive,
        updatedAt,
        days: new Map(),
      };
      planMap.set(planId, planEntry);
    } else if (isActive) {
      planEntry.isActive = true;
    }

    const dayId = String(row.day_id ?? slugifyId(String(row.day_name ?? "treino-a"))).trim();
    const dayName = String(row.day_name ?? "Treino A").trim();
    const dayOrder = Number(row.day_order) || planEntry.days.size + 1;
    const rowWeekdays = parseWeekdaysList(row.weekdays);

    let dayEntry = planEntry.days.get(dayId);
    if (!dayEntry) {
      dayEntry = {
        id: dayId,
        name: dayName,
        order: dayOrder,
        weekdays: rowWeekdays.length > 0 ? rowWeekdays : undefined,
        exercises: [],
      };
      planEntry.days.set(dayId, dayEntry);
    } else if (!dayEntry.weekdays && rowWeekdays.length > 0) {
      dayEntry.weekdays = rowWeekdays;
    }

    const ex = buildPlanExercise(
      {
        exerciseId: String(row.exercise_id ?? "").trim() || undefined,
        name: exName,
        muscleGroup: String(row.muscle_group ?? "").trim() || undefined,
        targetSets: Number(row.target_sets) || 3,
        targetReps: String(row.target_reps ?? "8-12"),
        restSeconds: Number(row.rest_seconds) || 90,
        notes: String(row.notes ?? "").trim() || undefined,
      },
      customExercises
    );

    dayEntry.exercises.push({
      order: Number(row.exercise_order) || dayEntry.exercises.length + 1,
      ex,
    });
  }

  return Array.from(planMap.values()).map((p) => ({
    id: p.id,
    name: p.name,
    source: p.id.startsWith("starter-") ? "starter" : "instinct",
    isActive: p.isActive,
    updatedAt: p.updatedAt,
    days: Array.from(p.days.values())
      .sort((a, b) => a.order - b.order)
      .map((d) => ({
        id: d.id,
        name: d.name,
        order: d.order,
        weekdays: d.weekdays,
        exercises: d.exercises
          .sort((a, b) => a.order - b.order)
          .map((item) => item.ex),
      })),
  }));
}

/**
 * Normalizes a GitHub blob/tree URL to its raw.githubusercontent.com equivalent.
 */
export function normalizeGitHubRawUrl(url: string): string {
  const trimmed = url.trim();
  const blobMatch = trimmed.match(
    /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i
  );
  if (blobMatch) {
    return `https://raw.githubusercontent.com/${blobMatch[1]}/${blobMatch[2]}/${blobMatch[3]}`;
  }
  return trimmed;
}
