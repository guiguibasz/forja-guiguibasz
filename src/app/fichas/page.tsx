"use client";

import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Github,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import {
  AI_AGENT_PLAN_PROMPT,
  parseWorkoutPlanInput,
  type PlanParseResult,
} from "@/lib/plan-parser";
import { buildCoachContextReport } from "@/lib/coach-export";
import { computePlanCycleStatus } from "@/lib/schedule";

const EXAMPLE_MARKDOWN_PLAN = `# Minha Ficha Personalizada
## Treino A · Peito e Ombro
- Supino Reto Barra: 4x8-10 (120s)
- Supino Inclinado Halter: 3x10-12 (90s)
- Elevação Lateral Halter: 4x12-15 (60s)
- Tríceps Corda na Polia: 3x12 (60s)

## Treino B · Costas e Bíceps
- Puxada Frontal Pronada: 4x8-12 (90s)
- Remada Curvada Barra: 4x8-10 (120s)
- Rosca Direta Barra W: 3x10 (75s)`;

export default function FichasPage() {
  const {
    state,
    activePlan,
    setActivePlan,
    upsertPlan,
    updatePlanCycle,
    deletePlan,
  } = useWorkoutStore();

  const [rawInput, setRawInput] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [fetchingGithub, setFetchingGithub] = useState(false);
  const [preview, setPreview] = useState<PlanParseResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedHistory, setCopiedHistory] = useState(false);
  const [copiedGemDoc, setCopiedGemDoc] = useState<"instructions" | "catalog" | null>(null);
  const [copiedPlanId, setCopiedPlanId] = useState<string | null>(null);
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(
    activePlan.id
  );

  const handleCopyPrompt = async () => {
    await navigator.clipboard?.writeText(AI_AGENT_PLAN_PROMPT);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleCopyHistory = async () => {
    const report = buildCoachContextReport(state);
    await navigator.clipboard?.writeText(report);
    setCopiedHistory(true);
    setTimeout(() => setCopiedHistory(false), 2000);
  };

  const handleCopyGemDoc = async (doc: "instructions" | "catalog") => {
    const resp = await fetch(`/api/gem-docs?doc=${doc}`);
    if (!resp.ok) return;
    const text = await resp.text();
    await navigator.clipboard?.writeText(text);
    setCopiedGemDoc(doc);
    setTimeout(() => setCopiedGemDoc(null), 2000);
  };

  const handleParse = (inputText?: string) => {
    const text = inputText ?? rawInput;
    setParseError(null);
    try {
      const result = parseWorkoutPlanInput(text, state.customExercises);
      setPreview(result);
    } catch (err) {
      setPreview(null);
      setParseError(
        err instanceof Error ? err.message : "Erro ao interpretar ficha."
      );
    }
  };

  const handleFetchGithub = async () => {
    if (!githubUrl.trim()) return;
    setFetchingGithub(true);
    setParseError(null);
    try {
      const resp = await fetch("/api/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: githubUrl }),
      });
      const data = (await resp.json()) as {
        content?: string;
        error?: string;
      };
      if (!resp.ok || data.error || !data.content) {
        throw new Error(data.error || "Não foi possível carregar o link.");
      }
      setRawInput(data.content);
      handleParse(data.content);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Erro ao buscar arquivo no GitHub."
      );
    } finally {
      setFetchingGithub(false);
    }
  };

  const handleSaveImported = () => {
    if (!preview) return;
    upsertPlan(preview.plan, true);
    setExpandedPlanId(preview.plan.id);
    setPreview(null);
    setRawInput("");
    setGithubUrl("");
  };

  const handleCopyPlanJson = async (planId: string) => {
    const plan = state.plans.find((p) => p.id === planId);
    if (!plan) return;
    await navigator.clipboard?.writeText(JSON.stringify(plan, null, 2));
    setCopiedPlanId(planId);
    setTimeout(() => setCopiedPlanId(null), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Editorial Title */}
      <div className="px-0.5 pt-1">
        <h1 className="text-[26px] font-medium tracking-tight text-white">
          Suas{" "}
          <span className="font-editorial text-[32px] italic font-normal text-zinc-100">
            fichas de treino.
          </span>
        </h1>
        <p className="mt-0.5 text-xs text-zinc-400">
          Comece com as genéricas ou importe sua ficha do agente IA em segundos.
        </p>
      </div>

      {/* AI Agent / Instinct Importer Card */}
      <section className="bento-card p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 glow-lime opacity-40"
        />

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-[#d4ff33]">
            <Sparkles className="h-3 w-3" />
            Importar da IA / GitHub
          </span>
          <h2 className="mt-2 text-base font-semibold text-white">
            Cole sua ficha ou puxe de um link
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Aceita JSON, texto/Markdown (ChatGPT/Instinct) ou CSV da planilha.
          </p>
        </div>

        {/* Ready-to-copy prompt, history & example buttons */}
        <div className="relative mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyHistory}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#d4ff33] px-3.5 py-1.5 text-xs font-bold text-[#050507] active:scale-95"
          >
            {copiedHistory ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedHistory ? "Histórico copiado!" : "Copiar Histórico p/ IA"}
          </button>

          <button
            type="button"
            onClick={handleCopyPrompt}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#050507] active:scale-95"
          >
            {copiedPrompt ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedPrompt ? "Prompt copiado!" : "Copiar Prompt p/ IA"}
          </button>

          <button
            type="button"
            onClick={() => {
              setRawInput(EXAMPLE_MARKDOWN_PLAN);
              handleParse(EXAMPLE_MARKDOWN_PLAN);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-200 active:scale-95"
          >
            <FileText className="h-3.5 w-3.5" />
            Testar exemplo
          </button>
        </div>

        {/* Gemini Skills / Portable SKILL.md Setup */}
        <div className="relative mt-3 rounded-2xl border border-white/[0.07] bg-black/40 p-3 text-xs">
          <p className="font-semibold text-zinc-200">
            Skill de Treinador (Gemini Skills · Claude · ChatGPT)
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-400">
            Formato aberto <code className="text-zinc-200">SKILL.md</code> (substituto oficial dos Gems no Gemini). Copie ou baixe abaixo para usar com{" "}
            <span className="text-zinc-200">@forja-coach</span>.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleCopyGemDoc("instructions")}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 text-[11px] font-medium text-zinc-200 active:scale-95"
            >
              {copiedGemDoc === "instructions" ? (
                <Check className="h-3 w-3 text-[#d4ff33]" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              {copiedGemDoc === "instructions"
                ? "SKILL.md copiado!"
                : "Copiar SKILL.md"}
            </button>
            <a
              href="/api/gem-docs?doc=instructions&download=1"
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 text-[11px] font-medium text-zinc-200 active:scale-95"
            >
              <Download className="h-3 w-3" />
              Baixar SKILL.md
            </a>
            <button
              type="button"
              onClick={() => handleCopyGemDoc("catalog")}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 text-[11px] font-medium text-zinc-200 active:scale-95"
            >
              {copiedGemDoc === "catalog" ? (
                <Check className="h-3 w-3 text-[#d4ff33]" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              {copiedGemDoc === "catalog"
                ? "Catálogo copiado!"
                : "Copiar Catálogo"}
            </button>
          </div>
        </div>

        {/* GitHub URL Import */}
        <div className="relative mt-3.5 flex gap-2">
          <div className="relative flex-1">
            <Github className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="Link do GitHub (.../plans/ficha.json)"
              className="min-h-[42px] w-full rounded-2xl border border-white/10 bg-black/45 pl-10 pr-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleFetchGithub}
            disabled={fetchingGithub || !githubUrl.trim()}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.08] px-3.5 text-xs font-semibold text-white disabled:opacity-40 active:scale-95"
          >
            <Download className="h-3.5 w-3.5" />
            {fetchingGithub ? "..." : "Puxar"}
          </button>
        </div>

        {/* Paste Textarea */}
        <textarea
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          rows={5}
          placeholder={`Cole aqui o JSON do seu agente ou lista:\n\n## Treino A - Peito\n- Supino Reto Barra: 4x8-10 (120s)\n- Crucifixo Máquina: 3x12 (60s)`}
          className="font-telemetry relative mt-3 w-full rounded-2xl border border-white/10 bg-black/45 p-3.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
        />

        {parseError && (
          <div className="relative mt-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-200">
            {parseError}
          </div>
        )}

        <div className="relative mt-3">
          <button
            type="button"
            onClick={() => handleParse()}
            disabled={!rawInput.trim()}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-4 text-xs font-semibold text-white disabled:opacity-40 active:scale-98"
          >
            <Upload className="h-4 w-4" />
            Pré-visualizar Ficha
          </button>
        </div>

        {/* Preview */}
        {preview && (
          <div className="relative mt-4 rounded-2xl border border-[#d4ff33]/35 bg-black/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-telemetry text-[10px] font-semibold uppercase tracking-wider text-[#d4ff33]">
                  Detectado: {preview.formatDetected}
                </span>
                <h3 className="text-sm font-semibold text-white">
                  {preview.plan.name}
                </h3>
              </div>
              <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-xs text-zinc-300">
                {preview.plan.days.length} treino(s)
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {preview.plan.days.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3"
                >
                  <p className="text-xs font-semibold text-[#d4ff33]">
                    {d.name}
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-zinc-300">
                    {d.exercises.map((ex, idx) => (
                      <li key={idx} className="flex justify-between gap-2">
                        <span className="truncate">{ex.name}</span>
                        <span className="font-telemetry shrink-0 text-zinc-500">
                          {ex.targetSets}×{ex.targetReps} · {ex.restSeconds}s
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSaveImported}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#d4ff33] px-4 text-sm font-bold text-[#050507] active:scale-98"
            >
              <Check className="h-4 w-4" />
              Salvar e Ativar Ficha
            </button>
          </div>
        )}
      </section>

      {/* Saved / Starter Plans List */}
      <section className="space-y-3">
        <h2 className="px-0.5 text-xs font-semibold uppercase tracking-widest text-zinc-500">
          Modelos e Fichas ({state.plans.length})
        </h2>

        {state.plans.map((plan) => {
          const isExpanded = expandedPlanId === plan.id;
          const cycle = computePlanCycleStatus(plan);
          return (
            <div
              key={plan.id}
              className={`bento-card p-4 transition ${
                plan.isActive ? "border-[#d4ff33]/40" : ""
              }`}
            >
              {plan.isActive && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 glow-lime opacity-35"
                />
              )}

              <div className="relative flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {plan.isActive && (
                      <span className="rounded-full bg-[#d4ff33] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#050507]">
                        Ativa
                      </span>
                    )}
                    <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-zinc-400">
                      {plan.source === "starter"
                        ? "Genérica"
                        : plan.source === "instinct"
                          ? "Planilha"
                          : "Importada"}
                    </span>
                    <span className="font-telemetry text-xs text-zinc-500">
                      {plan.days.length} dias
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-white">
                    {plan.name}
                  </h3>
                  {plan.description && (
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {plan.description}
                    </p>
                  )}
                  {plan.isActive && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-medium ${
                          cycle.status === "ok"
                            ? "border-white/10 bg-white/[0.04] text-zinc-300"
                            : "border-[#ff8a3d]/40 bg-[#ff8a3d]/15 text-[#ff8a3d]"
                        }`}
                      >
                        Semana {cycle.currentWeek}/{cycle.durationWeeks} ·{" "}
                        {cycle.remainingDays >= 0
                          ? `vence em ${cycle.remainingDays}d`
                          : `vencida há ${Math.abs(cycle.remainingDays)}d`}
                      </span>
                      {[4, 6, 8, 12].map((weeks) => (
                        <button
                          key={weeks}
                          type="button"
                          onClick={() =>
                            updatePlanCycle(plan.id, { durationWeeks: weeks })
                          }
                          className={`rounded-full px-2 py-0.5 font-medium transition ${
                            cycle.durationWeeks === weeks
                              ? "bg-white text-[#050507]"
                              : "border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {weeks}s
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          updatePlanCycle(plan.id, {
                            startedAt: new Date().toISOString(),
                          })
                        }
                        className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-zinc-400 hover:text-white"
                      >
                        Reiniciar hoje
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setExpandedPlanId(isExpanded ? null : plan.id)
                  }
                  aria-label="Ver detalhes da ficha"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-300"
                >
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>

              {isExpanded && (
                <div className="relative mt-3 space-y-2 border-t border-white/[0.08] pt-3">
                  {plan.days.map((day) => (
                    <div
                      key={day.id}
                      className="rounded-2xl border border-white/[0.06] bg-black/40 p-3 text-xs"
                    >
                      <p className="font-semibold text-zinc-200">{day.name}</p>
                      <ul className="mt-1.5 space-y-1 text-zinc-400">
                        {day.exercises.map((ex, i) => (
                          <li key={i} className="flex justify-between gap-2">
                            <span className="truncate">{ex.name}</span>
                            <span className="font-telemetry shrink-0 text-zinc-500">
                              {ex.targetSets}×{ex.targetReps}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              <div className="relative mt-3 flex flex-wrap items-center gap-2">
                {!plan.isActive && (
                  <button
                    type="button"
                    onClick={() => setActivePlan(plan.id)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#050507] active:scale-95"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Ativar Ficha
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleCopyPlanJson(plan.id)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-200 active:scale-95"
                >
                  {copiedPlanId === plan.id ? (
                    <Check className="h-3.5 w-3.5 text-[#d4ff33]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedPlanId === plan.id ? "Copiado" : "Copiar JSON"}
                </button>

                {state.plans.length > 1 && plan.source !== "starter" && (
                  <button
                    type="button"
                    onClick={() => deletePlan(plan.id)}
                    className="ml-auto inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
