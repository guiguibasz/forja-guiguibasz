import { describe, expect, it } from "vitest";
import {
  computeAllExercisePRs,
  computeExerciseHistory,
  estimate1RM,
} from "@/lib/metrics";
import {
  normalizeGitHubRawUrl,
  parseWorkoutPlanInput,
  planToSheetRows,
  sheetRowsToPlans,
} from "@/lib/plan-parser";
import {
  parseFlexibleNumber,
  sheetRowsToSetLogs,
} from "@/lib/sheets-normalizer";
import { mergePlans, mergeSetLogs } from "@/lib/storage";
import {
  computePlanCycleStatus,
  getScheduledDayForDate,
  getWeekCalendarSlots,
  inferDurationWeeksFromText,
  parseWeekdaysList,
} from "@/lib/schedule";
import { buildCoachContextReport } from "@/lib/coach-export";
import { createInitialState } from "@/lib/storage";
import { STARTER_PLANS } from "@/data/starter-plans";
import type { SetLog } from "@/types/workout";

describe("plan-parser", () => {
  it("parses JSON wrapped in markdown code fences", () => {
    const input = `Aqui está sua ficha:
\`\`\`json
{
  "name": "Treino Força IA",
  "days": [
    {
      "name": "Treino A · Empurrar",
      "exercises": [
        { "name": "Supino Reto Barra", "targetSets": 4, "targetReps": "6-8", "restSeconds": 120 }
      ]
    }
  ]
}
\`\`\``;
    const res = parseWorkoutPlanInput(input);
    expect(res.formatDetected).toBe("json");
    expect(res.plan.name).toBe("Treino Força IA");
    expect(res.plan.days).toHaveLength(1);
    expect(res.plan.days[0].exercises[0].exerciseId).toBe("supino-reto-barra");
    expect(res.plan.days[0].exercises[0].muscleGroup).toBe("Peito");
  });

  it("parses Portuguese markdown workout lists with sets, reps, rest, and notes", () => {
    const md = `# Ficha Hipertrofia
## Treino A - Peito
- Supino Inclinado Halter: 4x8-10 (90s)
- Crucifixo Máquina: 3x12-15 | 60s segurar 1s no pico
## Treino B - Costas
1. Puxada Frontal: 4 x 10 (1m30s)`;
    const res = parseWorkoutPlanInput(md);
    expect(res.formatDetected).toBe("markdown");
    expect(res.plan.name).toBe("Ficha Hipertrofia");
    expect(res.plan.days).toHaveLength(2);
    expect(res.plan.days[0].exercises[0].targetSets).toBe(4);
    expect(res.plan.days[0].exercises[0].targetReps).toBe("8-10");
    expect(res.plan.days[0].exercises[0].restSeconds).toBe(90);
    expect(res.plan.days[0].exercises[1].restSeconds).toBe(60);
    expect(res.plan.days[1].exercises[0].exerciseId).toBe("puxada-frontal");
  });

  it("round-trips a starter plan to Google Sheet rows and back", () => {
    const ppl = STARTER_PLANS[0];
    const rows = planToSheetRows(ppl);
    const restored = sheetRowsToPlans(rows);
    expect(restored).toHaveLength(1);
    expect(restored[0].id).toBe(ppl.id);
    expect(restored[0].days.length).toBe(ppl.days.length);
    expect(restored[0].days[0].exercises[0].name).toBe(
      ppl.days[0].exercises[0].name
    );
  });

  it("normalizes GitHub blob links to raw URLs", () => {
    expect(
      normalizeGitHubRawUrl(
        "https://github.com/user/repo/blob/main/plans/ficha.json"
      )
    ).toBe("https://raw.githubusercontent.com/user/repo/main/plans/ficha.json");
  });
});

describe("sheets-normalizer and metrics", () => {
  it("parses Brazilian comma decimals and Instinct partial rows", () => {
    expect(parseFlexibleNumber("32,5 kg")).toBe(32.5);

    const logs = sheetRowsToSetLogs([
      {
        date: "04/12/2026",
        exercise_name: "Supino reto",
        set_number: 1,
        weight_kg: "82,5",
        reps: 8,
        rpe: "8,5",
        source: "instinct",
      },
    ]);

    expect(logs).toHaveLength(1);
    expect(logs[0].date).toBe("2026-12-04");
    expect(logs[0].exerciseId).toBe("supino-reto-barra");
    expect(logs[0].weightKg).toBe(82.5);
    expect(logs[0].rpe).toBe(8.5);
    expect(logs[0].source).toBe("instinct");
  });

  it("computes exercise progression, 1RM, and PRs across mixed app + Instinct logs", () => {
    const logs: SetLog[] = [
      {
        logId: "l1",
        date: "2026-12-01",
        timestamp: "2026-12-01T18:00:00.000Z",
        source: "app",
        planId: "starter-ppl",
        dayName: "Treino A",
        exerciseId: "supino-reto-barra",
        exerciseName: "Supino Reto Barra",
        setNumber: 1,
        weightKg: 80,
        reps: 10,
        status: "done",
      },
      {
        logId: "l2",
        date: "2026-12-04",
        timestamp: "2026-12-04T18:10:00.000Z",
        source: "instinct",
        planId: "instinct-direct",
        dayName: "Treino A",
        exerciseId: "",
        exerciseName: "Supino reto",
        setNumber: 1,
        weightKg: 85,
        reps: 8,
        status: "done",
      },
    ];

    expect(estimate1RM(80, 10)).toBeCloseTo(106.7, 1);

    const history = computeExerciseHistory(logs, "supino-reto-barra");
    expect(history).toHaveLength(2);
    expect(history[1].maxWeightKg).toBe(85);
    expect(history[1].sources).toContain("instinct");

    const prs = computeAllExercisePRs(logs);
    expect(prs[0].maxWeightKg).toBe(85);
    expect(prs[0].totalSets).toBe(2);
  });

  it("preserves unsynced offline logs when merging remote logs", () => {
    const local: SetLog[] = [
      {
        logId: "offline-1",
        date: "2026-12-04",
        timestamp: "2026-12-04T19:00:00.000Z",
        source: "app",
        planId: "starter-ppl",
        dayName: "Treino A",
        exerciseId: "supino-reto-barra",
        exerciseName: "Supino Reto Barra",
        setNumber: 1,
        weightKg: 90,
        reps: 6,
        status: "done",
        synced: false,
      },
    ];
    const remote: SetLog[] = [
      {
        logId: "instinct-1",
        date: "2026-12-03",
        timestamp: "2026-12-03T19:00:00.000Z",
        source: "instinct",
        planId: "instinct-direct",
        dayName: "Treino B",
        exerciseId: "puxada-frontal",
        exerciseName: "Puxada Frontal Pronada",
        setNumber: 1,
        weightKg: 70,
        reps: 10,
        status: "done",
        synced: true,
      },
    ];

    const merged = mergeSetLogs(local, remote);
    expect(merged).toHaveLength(2);
    expect(merged.some((l) => l.logId === "offline-1" && l.synced === false)).toBe(true);
    expect(merged.some((l) => l.logId === "instinct-1")).toBe(true);
  });
});

describe("calendar and weekday scheduling", () => {
  it("parses weekday strings and maps calendar dates to scheduled workouts or rest", () => {
    expect(parseWeekdaysList("seg,qui")).toEqual(["seg", "qui"]);

    const ppl = STARTER_PLANS[0];
    // 2026-12-07 is a Monday (seg -> Push A); 2026-12-13 is a Sunday (dom -> Rest)
    const mondayWorkout = getScheduledDayForDate(ppl, "2026-12-07");
    const sundayWorkout = getScheduledDayForDate(ppl, "2026-12-13");

    expect(mondayWorkout?.id).toBe("ppl-a");
    expect(sundayWorkout).toBeNull();

    const slots = getWeekCalendarSlots("2026-12-07", "2026-12-07");
    expect(slots).toHaveLength(7);
    expect(slots[0].shortLabel).toBe("Seg");
    expect(slots[0].isToday).toBe(true);
    expect(slots[6].shortLabel).toBe("Dom");
  });

  it("preserves weekdays during Google Sheet round-trip", () => {
    const ppl = STARTER_PLANS[0];
    const rows = planToSheetRows(ppl);
    const restored = sheetRowsToPlans(rows);
    expect(restored[0].days[0].weekdays).toEqual(["seg", "qui"]);
  });

  it("infers block duration from description/JSON, detects expiring/expired plans, and returns null when undated", () => {
    expect(inferDurationWeeksFromText("Bloco de 6-8 semanas focado em força")).toBe(6);

    // Undated starter plan without durationWeeks or week mentions -> null
    expect(computePlanCycleStatus(STARTER_PLANS[0])).toBeNull();

    // Explicit durationWeeks in JSON
    const parsedWithDuration = parseWorkoutPlanInput(
      JSON.stringify({
        name: "Bloco IA",
        durationWeeks: 8,
        days: [{ name: "Treino A", exercises: [{ name: "Supino Reto Barra", targetSets: 3, targetReps: "8" }] }],
      })
    );
    expect(parsedWithDuration.plan.durationWeeks).toBe(8);

    const plan = {
      ...STARTER_PLANS[0],
      description: "Bloco de 6 semanas",
      startedAt: "2026-10-26T12:00:00.000Z",
    };

    // 38 days later (remaining = 4 days -> expiring)
    const expiring = computePlanCycleStatus(plan, new Date(2026, 11, 3));
    expect(expiring?.durationWeeks).toBe(6);
    expect(expiring?.remainingDays).toBe(4);
    expect(expiring?.status).toBe("expiring");

    // 45 days later (remaining = -3 days -> expired)
    const expired = computePlanCycleStatus(plan, new Date(2026, 11, 10));
    expect(expired?.remainingDays).toBe(-3);
    expect(expired?.status).toBe("expired");
  });
});

describe("coach-export", () => {
  it("builds a complete Markdown summary including loads, notes, and frequency", () => {
    const state = createInitialState();
    state.logs = [
      {
        logId: "c1",
        date: "2026-12-06",
        timestamp: "2026-12-06T18:00:00.000Z",
        source: "instinct",
        planId: "starter-ppl",
        dayName: "Treino A",
        exerciseId: "supino-reto-barra",
        exerciseName: "Supino Reto Barra",
        setNumber: 1,
        weightKg: 82.5,
        reps: 8,
        rpe: 8.5,
        status: "done",
        notes: "Ombro esquerdo incomodou na última rep",
      },
    ];

    const report = buildCoachContextReport(state, new Date(2026, 11, 7));
    expect(report).toContain("PPL — Push / Pull / Legs");
    expect(report).toContain("82.5kg×8 (RPE 8.5)");
    expect(report).toContain("Ombro esquerdo incomodou na última rep");
    expect(report).toContain("Séries registradas via Instinct (WhatsApp):** 1");
  });
});

describe("imported 4-day plan + mergePlans sync", () => {
  it("schedules only Mon/Tue/Thu/Sat and leaves Wed/Fri/Sun as rest even after syncing with older active starter plan", () => {
    const userJson = JSON.stringify({
      name: "Força Upper & Recomposição · Bloco 1",
      description: "Bloco de 6-8 semanas",
      days: [
        { name: "Treino A · Push Força", weekdays: ["seg"], exercises: [{ name: "Supino Reto Barra", muscleGroup: "Peito", targetSets: 4, targetReps: "5-7", restSeconds: 120 }] },
        { name: "Treino B · Pull", weekdays: ["ter"], exercises: [{ name: "Puxada Frontal Pronada", muscleGroup: "Costas", targetSets: 4, targetReps: "8-10", restSeconds: 90 }] },
        { name: "Treino C · Lower Máquinas", weekdays: ["qui"], exercises: [{ name: "Leg Press 45°", muscleGroup: "Quadríceps", targetSets: 4, targetReps: "8-10", restSeconds: 120 }] },
        { name: "Treino D · Upper Força", weekdays: ["sab"], exercises: [{ name: "Supino Inclinado Halter", muscleGroup: "Peito", targetSets: 4, targetReps: "6-8", restSeconds: 120 }] },
      ],
    });

    const parsed = parseWorkoutPlanInput(userJson);
    const localPlans = [
      parsed.plan,
      { ...STARTER_PLANS[0], isActive: false, updatedAt: parsed.plan.updatedAt },
    ];
    // Simulate remote sheet still having older starter-ppl marked isActive: true
    const remotePlans = [
      { ...STARTER_PLANS[0], isActive: true, updatedAt: "2026-12-07T17:32:00.000Z" },
      { ...parsed.plan, isActive: true },
    ];

    const merged = mergePlans(localPlans, remotePlans);
    const active = merged.find((p) => p.isActive);
    expect(active?.id).toBe(parsed.plan.id);
    expect(getScheduledDayForDate(active!, "2026-12-07")?.name).toContain("Treino A"); // Seg
    expect(getScheduledDayForDate(active!, "2026-12-08")?.name).toContain("Treino B"); // Ter
    expect(getScheduledDayForDate(active!, "2026-12-09")).toBeNull(); // Qua (Descanso)
    expect(getScheduledDayForDate(active!, "2026-12-10")?.name).toContain("Treino C"); // Qui
    expect(getScheduledDayForDate(active!, "2026-12-11")).toBeNull(); // Sex (Descanso)
    expect(getScheduledDayForDate(active!, "2026-12-12")?.name).toContain("Treino D"); // Sáb
    expect(getScheduledDayForDate(active!, "2026-12-13")).toBeNull(); // Dom (Descanso)
  });
});
