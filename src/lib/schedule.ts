import { getLocalDateStr } from "@/lib/metrics";
import type { SetLog, WeekdayKey, WorkoutDay, WorkoutPlan } from "@/types/workout";

export interface WeekdayMeta {
  key: WeekdayKey;
  short: string;
  full: string;
  jsDay: number;
}

/** Monday-first weekday metadata matching Brazilian calendar conventions. */
export const WEEKDAYS_ORDERED: WeekdayMeta[] = [
  { key: "seg", short: "Seg", full: "Segunda-feira", jsDay: 1 },
  { key: "ter", short: "Ter", full: "Terça-feira", jsDay: 2 },
  { key: "qua", short: "Qua", full: "Quarta-feira", jsDay: 3 },
  { key: "qui", short: "Qui", full: "Quinta-feira", jsDay: 4 },
  { key: "sex", short: "Sex", full: "Sexta-feira", jsDay: 5 },
  { key: "sab", short: "Sáb", full: "Sábado", jsDay: 6 },
  { key: "dom", short: "Dom", full: "Domingo", jsDay: 0 },
];

const JS_DAY_TO_KEY: WeekdayKey[] = [
  "dom",
  "seg",
  "ter",
  "qua",
  "qui",
  "sex",
  "sab",
];

/**
 * Parses a YYYY-MM-DD string as local midnight so UTC offsets never shift the day.
 */
export function parseLocalDate(dateStr: string): Date {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function getWeekdayKey(dateStrOrDate: string | Date): WeekdayKey {
  const d =
    typeof dateStrOrDate === "string"
      ? parseLocalDate(dateStrOrDate)
      : dateStrOrDate;
  return JS_DAY_TO_KEY[d.getDay()];
}

export function getWeekdayMeta(key: WeekdayKey): WeekdayMeta {
  return (
    WEEKDAYS_ORDERED.find((w) => w.key === key) ?? WEEKDAYS_ORDERED[0]
  );
}

export function formatReadableDatePt(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  const meta = getWeekdayMeta(getWeekdayKey(d));
  const months = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ];
  return `${meta.full}, ${d.getDate()} ${months[d.getMonth()]}`;
}

export interface WeekCalendarSlot {
  dateStr: string;
  dayNumber: number;
  weekdayKey: WeekdayKey;
  shortLabel: string;
  isToday: boolean;
}

/**
 * Returns the 7 Monday–Sunday slots for the week containing `referenceDateStr`.
 */
export function getWeekCalendarSlots(
  referenceDateStr: string = getLocalDateStr(),
  todayStr: string = getLocalDateStr()
): WeekCalendarSlot[] {
  const ref = parseLocalDate(referenceDateStr);
  const jsDay = ref.getDay(); // 0=Sun, 1=Mon..6=Sat
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;

  const monday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + offsetToMonday);
  const slots: WeekCalendarSlot[] = [];

  for (let i = 0; i < 7; i += 1) {
    const cur = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i
    );
    const key = getWeekdayKey(cur);
    const meta = getWeekdayMeta(key);
    const dateStr = getLocalDateStr(cur);
    slots.push({
      dateStr,
      dayNumber: cur.getDate(),
      weekdayKey: key,
      shortLabel: meta.short,
      isToday: dateStr === todayStr,
    });
  }

  return slots;
}

/**
 * Shifts a YYYY-MM-DD date string by `deltaDays`.
 */
export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + deltaDays);
  return getLocalDateStr(d);
}

/**
 * Returns the WorkoutDay scheduled for a given calendar date, or null for rest days.
 * If no days in the plan declare weekdays yet, rotates smoothly Mon–Fri across days.
 */
export function getScheduledDayForDate(
  plan: WorkoutPlan,
  dateStr: string
): WorkoutDay | null {
  if (plan.days.length === 0) return null;
  const key = getWeekdayKey(dateStr);

  const hasExplicitWeekdays = plan.days.some(
    (d) => d.weekdays && d.weekdays.length > 0
  );

  if (hasExplicitWeekdays) {
    return (
      plan.days.find((d) => d.weekdays?.includes(key)) ?? null
    );
  }

  // Fallback spacing when an imported plan has no explicit weekdays assigned yet.
  const count = plan.days.length;
  const defaultSlotsByCount: Record<number, WeekdayKey[]> = {
    1: ["seg"],
    2: ["seg", "qui"],
    3: ["seg", "qua", "sex"],
    4: ["seg", "ter", "qui", "sex"],
    5: ["seg", "ter", "qua", "qui", "sex"],
  };
  const fallbackSlots =
    defaultSlotsByCount[count] ?? ["seg", "ter", "qua", "qui", "sex", "sab"];
  const slotIdx = fallbackSlots.indexOf(key);
  if (slotIdx === -1) return null;
  return plan.days[slotIdx % count] ?? null;
}

/**
 * Extracts a weekday->dayId map for editing weekly schedules in UI.
 */
export function getPlanWeekScheduleMap(
  plan: WorkoutPlan
): Record<WeekdayKey, string | "rest"> {
  const result: Record<WeekdayKey, string | "rest"> = {
    seg: "rest",
    ter: "rest",
    qua: "rest",
    qui: "rest",
    sex: "rest",
    sab: "rest",
    dom: "rest",
  };

  for (const w of WEEKDAYS_ORDERED) {
    const found = plan.days.find((d) => d.weekdays?.includes(w.key));
    if (found) result[w.key] = found.id;
  }

  return result;
}

/**
 * Summarizes logged sets for each calendar date.
 */
export function summarizeLogsByDate(logs: SetLog[]) {
  const map = new Map<
    string,
    { setsCount: number; volumeKg: number; dayNames: string[]; hasInstinct: boolean }
  >();

  for (const log of logs) {
    if (log.status !== "done") continue;
    const prev = map.get(log.date) ?? {
      setsCount: 0,
      volumeKg: 0,
      dayNames: [],
      hasInstinct: false,
    };
    prev.setsCount += 1;
    prev.volumeKg += Math.round(log.weightKg * log.reps);
    if (log.dayName && !prev.dayNames.includes(log.dayName)) {
      prev.dayNames.push(log.dayName);
    }
    if (log.source === "instinct") prev.hasInstinct = true;
    map.set(log.date, prev);
  }

  return map;
}

/**
 * Estimates workout duration in minutes from target sets and rest intervals.
 */
export function estimateWorkoutMinutes(day: WorkoutDay): number {
  const totalSeconds = day.exercises.reduce((acc, ex) => {
    const workPerSet = 40;
    return acc + ex.targetSets * (workPerSet + ex.restSeconds);
  }, 0);
  return Math.max(15, Math.round(totalSeconds / 60));
}

/**
 * Parses weekday tokens such as "seg,qui" or "Seg e Qui" into WeekdayKey[].
 */
export function parseWeekdaysList(raw: unknown): WeekdayKey[] {
  if (Array.isArray(raw)) {
    return raw
      .flatMap((v) => parseWeekdaysList(String(v)))
      .filter((v, idx, arr) => arr.indexOf(v) === idx);
  }
  const text = String(raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (!text.trim()) return [];

  const matches: WeekdayKey[] = [];
  const rules: Array<[RegExp, WeekdayKey]> = [
    [/\b(seg|segunda|mon)\b/, "seg"],
    [/\b(ter|terca|tue)\b/, "ter"],
    [/\b(qua|quarta|wed)\b/, "qua"],
    [/\b(qui|quinta|thu)\b/, "qui"],
    [/\b(sex|sexta|fri)\b/, "sex"],
    [/\b(sab|sabado|sat)\b/, "sab"],
    [/\b(dom|domingo|sun)\b/, "dom"],
  ];

  for (const [regex, key] of rules) {
    if (regex.test(text)) matches.push(key);
  }
  return matches;
}

export interface PlanCycleStatus {
  durationWeeks: number;
  startDateStr: string;
  elapsedDays: number;
  totalDays: number;
  remainingDays: number;
  currentWeek: number;
  actualWeek: number;
  progressPct: number;
  status: "ok" | "expiring" | "expired";
}

/**
 * Extracts planned block length in weeks from text such as "Bloco de 6-8 semanas"
 * or "Mesociclo de 8 semanas". Returns the starting checkpoint for range formats.
 */
export function inferDurationWeeksFromText(text?: string): number | undefined {
  if (!text) return undefined;
  const match = text.match(/(\d{1,2})\s*(?:[-–a]\s*\d{1,2}\s*)?(?:semanas?|sem\b|weeks?)/i);
  if (!match) return undefined;
  const weeks = Number(match[1]);
  if (!Number.isFinite(weeks) || weeks < 1 || weeks > 52) return undefined;
  return weeks;
}

/**
 * Computes how far along a training block is and whether it is nearing renewal.
 */
export function computePlanCycleStatus(
  plan: WorkoutPlan,
  referenceDate: Date = new Date()
): PlanCycleStatus | null {
  const rawWeeks =
    plan.durationWeeks ?? inferDurationWeeksFromText(plan.description);
  if (!rawWeeks || rawWeeks < 1) {
    return null;
  }
  const durationWeeks = Math.max(1, Math.round(rawWeeks));

  const rawStart = plan.startedAt || plan.updatedAt;
  let startDate: Date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawStart)) {
    startDate = parseLocalDate(rawStart);
  } else {
    const parsed = new Date(rawStart);
    startDate = Number.isNaN(parsed.getTime())
      ? new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate())
      : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  const elapsedDays = Math.max(
    0,
    Math.round((refMidnight.getTime() - startDate.getTime()) / 86400000)
  );
  const totalDays = durationWeeks * 7;
  const remainingDays = totalDays - elapsedDays;
  const actualWeek = Math.floor(elapsedDays / 7) + 1;
  const currentWeek = Math.min(durationWeeks, actualWeek);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round((elapsedDays / totalDays) * 100))
  );

  const status: PlanCycleStatus["status"] =
    remainingDays < 0
      ? "expired"
      : remainingDays <= 7
        ? "expiring"
        : "ok";

  return {
    durationWeeks,
    startDateStr: getLocalDateStr(startDate),
    elapsedDays,
    totalDays,
    remainingDays,
    currentWeek,
    actualWeek,
    progressPct,
    status,
  };
}
