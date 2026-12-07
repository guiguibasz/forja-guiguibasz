import {
  computeAllExercisePRs,
  computeExerciseHistory,
  computeSummaryStats,
  getLocalDateStr,
} from "@/lib/metrics";
import type { AppDatabaseState } from "@/types/workout";

/**
 * Generates a concise Markdown briefing of the user's current plan,
 * workout frequency, muscle volume, exercise loads/RPE, notes, and body metrics
 * ready to paste into the Gemini "forja-coach" Skill or any AI coach.
 */
export function buildCoachContextReport(
  state: AppDatabaseState,
  referenceDate: Date = new Date()
): string {
  const todayStr = getLocalDateStr(referenceDate);
  const activePlan =
    state.plans.find((p) => p.isActive) ?? state.plans[0];
  const stats = computeSummaryStats(state.logs, state.plans, referenceDate);
  const prs = computeAllExercisePRs(state.logs, state.customExercises);

  const lines: string[] = [
    `# Meu Histórico de Treino — Forja (${todayStr})`,
    "",
    "## 1. Ficha Atual",
    activePlan
      ? `- **Plano ativo:** ${activePlan.name} (${activePlan.days.length} treinos)`
      : "- Nenhum plano ativo cadastrado.",
  ];

  if (activePlan) {
    for (const day of activePlan.days) {
      const wd =
        day.weekdays && day.weekdays.length > 0
          ? ` [${day.weekdays.join(", ")}]`
          : "";
      const exSummary = day.exercises
        .map((e) => `${e.name} (${e.targetSets}×${e.targetReps})`)
        .join("; ");
      lines.push(`- **${day.name}**${wd}: ${exSummary}`);
    }
  }

  lines.push(
    "",
    "## 2. Frequência & Volume",
    `- **Total de sessões registradas:** ${stats.totalSessions}`,
    `- **Treinos nos últimos 7 dias:** ${stats.sessionsLast7Days}`,
    `- **Volume últimos 7 dias:** ${stats.weekVolumeKg.toLocaleString("pt-BR")} kg`,
    `- **Volume últimos 30 dias:** ${stats.monthVolumeKg.toLocaleString("pt-BR")} kg`,
    `- **Séries registradas via Instinct (WhatsApp):** ${stats.instinctSetsCount}`,
    `- **Último treino:** ${stats.lastWorkoutDate ?? "nenhum registro ainda"}`
  );

  if (stats.setsByMuscle.length > 0) {
    lines.push("", "## 3. Séries por Grupo Muscular (últimos 30 dias)");
    for (const m of stats.setsByMuscle) {
      lines.push(`- ${m.muscle}: ${m.sets} séries`);
    }
  }

  if (prs.length > 0) {
    lines.push("", "## 4. Cargas, Recordes e Sessões Recentes por Exercício");
    for (const pr of prs.slice(0, 20)) {
      const history = computeExerciseHistory(
        state.logs,
        pr.exerciseId,
        state.customExercises
      );
      const latest = history[history.length - 1];
      const latestSets = latest
        ? latest.sets
            .map(
              (s) =>
                `${s.weightKg}kg×${s.reps}${s.rpe ? ` (RPE ${s.rpe})` : ""}`
            )
            .join(", ")
        : "";
      lines.push(
        `- **${pr.exerciseName}** | PR: ${pr.maxWeightKg}kg (1RM est. ${pr.best1RM}kg) | Sessões: ${history.length}${
          latest ? ` | Último (${latest.date}): ${latestSets}` : ""
        }`
      );
    }
  }

  const notesLogs = [...state.logs]
    .filter((l) => l.notes && l.notes.trim().length > 0)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 20);

  if (notesLogs.length > 0) {
    lines.push("", "## 5. Minhas Observações nos Treinos");
    for (const l of notesLogs) {
      lines.push(
        `- ${l.date} · ${l.exerciseName} (${l.source}): "${l.notes?.trim()}"`
      );
    }
  }

  if (state.metrics.length > 0) {
    lines.push("", "## 6. Medidas Corporais Recentes");
    for (const m of [...state.metrics].reverse().slice(0, 8)) {
      const parts = [
        m.weightKg ? `${m.weightKg}kg` : null,
        m.waistCm ? `cintura ${m.waistCm}cm` : null,
        m.bodyFatPct ? `${m.bodyFatPct}% BF` : null,
        m.notes ? `"${m.notes}"` : null,
      ].filter(Boolean);
      lines.push(`- ${m.date}: ${parts.join(" · ")}`);
    }
  }

  lines.push(
    "",
    "---",
    "Analise meu histórico, frequência, cargas e observações acima e faça sua entrevista inicial comigo antes de montar minha nova ficha no formato JSON do Forja."
  );

  return lines.join("\n");
}
