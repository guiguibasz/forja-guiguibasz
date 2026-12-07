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
  const { state, activePlan, setActivePlan, upsertPlan, deletePlan } =
    useWorkoutStore();

  const [rawInput, setRawInput] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [fetchingGithub, setFetchingGithub] = useState(false);
  const [preview, setPreview] = useState<PlanParseResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedPlanId, setCopiedPlanId] = useState<string | null>(null);
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(
    activePlan.id
  );

  const handleCopyPrompt = async () => {
    await navigator.clipboard?.writeText(AI_AGENT_PLAN_PROMPT);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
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
      {/* AI Agent / Instinct Importer Card */}
      <section className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-zinc-900 to-emerald-950/20 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              <Sparkles className="h-3 w-3" />
              Importar Ficha da IA
            </span>
            <h2 className="mt-1.5 text-base font-bold text-white">
              Cole a ficha do seu agente IA ou puxe do GitHub
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Aceita JSON, texto/Markdown (ex: lista do ChatGPT/Instinct) ou CSV
              da planilha.
            </p>
          </div>
        </div>

        {/* Ready-to-copy prompt button */}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyPrompt}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 active:scale-95"
          >
            {copiedPrompt ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedPrompt
              ? "Prompt copiado!"
              : "Copiar Prompt para Agente IA"}
          </button>

          <button
            type="button"
            onClick={() => {
              setRawInput(EXAMPLE_MARKDOWN_PLAN);
              handleParse(EXAMPLE_MARKDOWN_PLAN);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 active:scale-95"
          >
            <FileText className="h-3.5 w-3.5" />
            Testar com exemplo
          </button>
        </div>

        {/* GitHub URL Import */}
        <div className="mt-3 flex gap-2">
          <div className="relative flex-1">
            <Github className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="Link do GitHub (ex: .../plans/ficha.json)"
              className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-9 pr-3 text-xs text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleFetchGithub}
            disabled={fetchingGithub || !githubUrl.trim()}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 text-xs font-semibold text-zinc-100 disabled:opacity-40 active:scale-95"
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
          placeholder={`Cole aqui o JSON do seu agente ou lista simples:\n\n## Treino A - Peito\n- Supino Reto Barra: 4x8-10 (120s)\n- Crucifixo Máquina: 3x12 (60s)`}
          className="mt-3 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
        />

        {parseError && (
          <div className="mt-2 rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-300">
            {parseError}
          </div>
        )}

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => handleParse()}
            disabled={!rawInput.trim()}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-800 px-4 text-xs font-semibold text-white disabled:opacity-40 active:scale-98"
          >
            <Upload className="h-4 w-4" />
            Pré-visualizar Ficha
          </button>
        </div>

        {/* Preview */}
        {preview && (
          <div className="mt-4 rounded-2xl border border-emerald-500/35 bg-zinc-950/90 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  Detectado: {preview.formatDetected.toUpperCase()}
                </span>
                <h3 className="text-sm font-bold text-white">
                  {preview.plan.name}
                </h3>
              </div>
              <span className="rounded-lg bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">
                {preview.plan.days.length} treino(s)
              </span>
            </div>

            <div className="mt-2.5 space-y-2">
              {preview.plan.days.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-2.5"
                >
                  <p className="text-xs font-bold text-emerald-300">
                    {d.name}
                  </p>
                  <ul className="mt-1 space-y-0.5 text-xs text-zinc-300">
                    {d.exercises.map((ex, idx) => (
                      <li key={idx} className="flex justify-between gap-2">
                        <span className="truncate">{ex.name}</span>
                        <span className="shrink-0 text-zinc-500">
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
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 active:scale-98"
            >
              <Check className="h-4 w-4" />
              Salvar e Ativar Esta Ficha
            </button>
          </div>
        )}
      </section>

      {/* Saved / Starter Plans List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
            Suas Fichas ({state.plans.length})
          </h2>
        </div>

        {state.plans.map((plan) => {
          const isExpanded = expandedPlanId === plan.id;
          return (
            <div
              key={plan.id}
              className={`rounded-2xl border p-4 transition ${
                plan.isActive
                  ? "border-emerald-500/50 bg-zinc-900"
                  : "border-zinc-800 bg-zinc-900/60"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {plan.isActive && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        Ativa
                      </span>
                    )}
                    <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] uppercase tracking-wider text-zinc-400">
                      {plan.source === "starter"
                        ? "Genérica"
                        : plan.source === "instinct"
                          ? "Planilha/Instinct"
                          : "Importada"}
                    </span>
                    <span className="text-xs text-zinc-500">
                      {plan.days.length} dias
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-white">
                    {plan.name}
                  </h3>
                  {plan.description && (
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {plan.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setExpandedPlanId(isExpanded ? null : plan.id)
                  }
                  aria-label="Ver detalhes da ficha"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-300"
                >
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>

              {isExpanded && (
                <div className="mt-3 space-y-2 border-t border-zinc-800 pt-3">
                  {plan.days.map((day) => (
                    <div
                      key={day.id}
                      className="rounded-xl bg-zinc-950/70 p-2.5 text-xs"
                    >
                      <p className="font-semibold text-zinc-200">{day.name}</p>
                      <ul className="mt-1 space-y-0.5 text-zinc-400">
                        {day.exercises.map((ex, i) => (
                          <li key={i} className="flex justify-between gap-2">
                            <span className="truncate">{ex.name}</span>
                            <span className="shrink-0 text-zinc-500">
                              {ex.targetSets}×{ex.targetReps}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {!plan.isActive && (
                  <button
                    type="button"
                    onClick={() => setActivePlan(plan.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 active:scale-95"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Ativar Ficha
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleCopyPlanJson(plan.id)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 active:scale-95"
                >
                  {copiedPlanId === plan.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedPlanId === plan.id ? "Copiado" : "Copiar JSON"}
                </button>

                {state.plans.length > 1 && plan.source !== "starter" && (
                  <button
                    type="button"
                    onClick={() => deletePlan(plan.id)}
                    className="ml-auto inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-500/10"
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
