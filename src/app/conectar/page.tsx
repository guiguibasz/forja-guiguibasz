"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  MessageCircle,
  RefreshCw,
  Smartphone,
  Sparkles,
  Timer,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { MiniRingProgress } from "@/components/RadialGauge";

const INSTINCT_WHATSAPP_EXAMPLES = [
  {
    title: "Registrar treino na hora",
    prompt:
      "Instinct, registra na aba Sessoes_Log da planilha de treino (source: instinct, hoje): Supino Reto Barra — série 1: 80kg x 10, série 2: 80kg x 9, série 3: 75kg x 10, RPE 8.",
  },
  {
    title: "Tirar dúvida de exercício",
    prompt:
      "Instinct, estou na academia agora. Como faço o Stiff com barra sem sobrecarregar a lombar e quantas séries estão na minha ficha hoje na planilha?",
  },
  {
    title: "Criar ficha nova via GitHub / Sheets",
    prompt:
      "Instinct, lê o arquivo INSTINCT_INTEGRATION.md no meu repo do GitHub e atualiza a aba Planos_Treino da minha planilha com um novo plano Upper/Lower de 4 dias.",
  },
];

export default function ConectarPage() {
  const {
    state,
    hydrated,
    updateSyncConfig,
    syncNow,
    isSyncing,
    remoteConfigured,
    envAvailability,
  } = useWorkoutStore();

  const [appsScriptUrl, setAppsScriptUrl] = useState(
    state.syncConfig.appsScriptUrl ?? ""
  );
  const [appsScriptToken, setAppsScriptToken] = useState(
    state.syncConfig.appsScriptToken ?? ""
  );
  const [githubRepoUrl, setGithubRepoUrl] = useState(
    state.syncConfig.githubRepoUrl ?? ""
  );
  const [showToken, setShowToken] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [inlineResult, setInlineResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    setAppsScriptUrl(state.syncConfig.appsScriptUrl ?? "");
    setAppsScriptToken(state.syncConfig.appsScriptToken ?? "");
    setGithubRepoUrl(state.syncConfig.githubRepoUrl ?? "");
  }, [
    hydrated,
    state.syncConfig.appsScriptUrl,
    state.syncConfig.appsScriptToken,
    state.syncConfig.githubRepoUrl,
  ]);

  const handleCopyAppsScript = async () => {
    try {
      const tokenQuery = appsScriptToken.trim()
        ? `?token=${encodeURIComponent(appsScriptToken.trim())}`
        : "";
      const resp = await fetch(`/api/apps-script${tokenQuery}`);
      if (!resp.ok) throw new Error("Falha ao carregar template.");
      const code = await resp.text();
      await navigator.clipboard?.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      alert(
        "Não foi possível copiar automaticamente. Copie de google-apps-script/Code.gs no seu GitHub."
      );
    }
  };

  const handleSaveAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setInlineResult(null);
    const nextPatch = {
      mode: (appsScriptUrl.trim() ? "apps_script" : "local") as
        | "apps_script"
        | "local",
      appsScriptUrl: appsScriptUrl.trim(),
      appsScriptToken: appsScriptToken.trim(),
      githubRepoUrl: githubRepoUrl.trim(),
    };
    updateSyncConfig(nextPatch);
    if (nextPatch.appsScriptUrl || envAvailability.serviceAccountConfigured) {
      const res = await syncNow({ overrideConfig: nextPatch });
      setInlineResult(res);
    } else {
      setInlineResult({
        ok: true,
        message: "Configuração local salva no aparelho.",
      });
    }
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `forja-treino-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Editorial Header */}
      <div className="px-0.5 pt-1">
        <h1 className="text-[26px] font-medium tracking-tight text-white">
          Conexão{" "}
          <span className="font-editorial text-[32px] italic font-normal text-zinc-100">
            Instinct & Base.
          </span>
        </h1>
        <p className="mt-0.5 text-xs text-zinc-400">
          App e WhatsApp lendo e escrevendo na mesma planilha Google Sheets.
        </p>
      </div>

      {/* Hero Connection Telemetry Card */}
      <section className="bento-card p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 glow-sky opacity-60"
        />

        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MiniRingProgress
              value={remoteConfigured ? 1 : 0}
              max={1}
              size={46}
              strokeColor={remoteConfigured ? "#38bdf8" : "#71717a"}
            >
              <Cloud className="h-4 w-4 text-sky-300" />
            </MiniRingProgress>
            <div>
              <p className="text-sm font-semibold text-white">
                {remoteConfigured ? "Planilha Conectada" : "Modo Local no iPhone"}
              </p>
              <p className="font-telemetry text-[11px] text-zinc-400">
                {state.outbox.length} pendência(s) na fila
              </p>
            </div>
          </div>

          <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
            R$ 0
          </span>
        </div>

        <div className="relative mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => syncNow()}
            disabled={isSyncing}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 text-xs font-semibold text-[#050507] disabled:opacity-50 active:scale-98"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
            />
            {isSyncing ? "Sincronizando..." : "Sincronizar Agora"}
          </button>

          {state.syncConfig.sheetUrl && (
            <a
              href={state.syncConfig.sheetUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-4 text-xs font-semibold text-white"
            >
              Planilha
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </section>

      {/* 2-minute Google Apps Script Setup */}
      <section className="bento-card p-4">
        <h2 className="text-sm font-semibold text-white">
          Conectar Google Sheets em 2 minutos
        </h2>
        <ol className="mt-2.5 space-y-2 text-xs text-zinc-300">
          <li>
            1. Crie uma planilha em{" "}
            <a
              href="https://sheets.new"
              target="_blank"
              rel="noreferrer"
              className="text-[#d4ff33] underline"
            >
              sheets.new
            </a>{" "}
            e abra <strong>Extensões → Apps Script</strong>.
          </li>
          <li>
            2. Cole o código abaixo (não precisa editar nada!), salve e rode{" "}
            <strong>setupSheet</strong> uma vez.
          </li>
          <li>
            3. Clique em <strong>Implantar → App da Web</strong> (Executar como:{" "}
            <em>Eu</em> / Acesso: <em>Qualquer pessoa</em>) e cole a URL{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5">/exec</code>{" "}
            abaixo.
          </li>
        </ol>

        <button
          type="button"
          onClick={handleCopyAppsScript}
          className="mt-3.5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.07] px-4 text-xs font-semibold text-[#d4ff33] active:scale-98"
        >
          {copiedCode ? (
            <Check className="h-4 w-4" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          {copiedCode
            ? "Código Code.gs copiado!"
            : appsScriptToken.trim()
              ? "Copiar Code.gs (já com seu token)"
              : "Copiar Code.gs (sem precisar de token)"}
        </button>

        <form onSubmit={handleSaveAndSync} className="mt-4 space-y-3">
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
              URL do Web App (Apps Script)
            </label>
            <input
              type="url"
              value={appsScriptUrl}
              onChange={(e) => setAppsScriptUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="min-h-[42px] w-full rounded-2xl border border-white/10 bg-black/45 px-3.5 text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
              Token (opcional — deixe vazio se não colocou senha)
            </label>
            <div className="relative">
              <input
                type={showToken ? "text" : "password"}
                value={appsScriptToken}
                onChange={(e) => setAppsScriptToken(e.target.value)}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Deixe vazio ou digite o mesmo SYNC_TOKEN"
                className="min-h-[42px] w-full rounded-2xl border border-white/10 bg-black/45 pl-3.5 pr-11 text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                aria-label={showToken ? "Ocultar token" : "Mostrar token"}
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:text-white"
              >
                {showToken ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
              Repositório GitHub (opcional)
            </label>
            <input
              type="url"
              value={githubRepoUrl}
              onChange={(e) => setGithubRepoUrl(e.target.value)}
              placeholder="https://github.com/guiguibasz/forja-guiguibasz"
              className="min-h-[42px] w-full rounded-2xl border border-white/10 bg-black/45 px-3.5 text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
            />
          </div>

          {inlineResult && (
            <div
              className={`rounded-2xl border px-3.5 py-2.5 text-xs ${
                inlineResult.ok
                  ? "border-[#2ee59d]/35 bg-[#2ee59d]/10 text-[#a7f3d0]"
                  : "border-red-500/35 bg-red-500/10 text-red-200"
              }`}
            >
              <p className="font-semibold">{inlineResult.message}</p>
              {!inlineResult.ok &&
                inlineResult.message.toLowerCase().includes("token") && (
                  <p className="mt-1 text-[11px] text-red-200/80">
                    Para resolver de vez: no Apps Script deixe{" "}
                    <code className="rounded bg-black/40 px-1">
                      var SYNC_TOKEN = &quot;&quot;;
                    </code>{" "}
                    salve, vá em{" "}
                    <strong>
                      Implantar → Gerenciar implantações → Editar → Versão: Nova
                      versão → Implantar
                    </strong>{" "}
                    e deixe o campo Token vazio aqui.
                  </p>
                )}
            </div>
          )}

          <button
            type="submit"
            disabled={isSyncing}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#d4ff33] px-4 text-sm font-bold text-[#050507] disabled:opacity-50 active:scale-98"
          >
            {isSyncing ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Testando conexão...
              </>
            ) : (
              "Salvar e Testar Conexão"
            )}
          </button>
        </form>
      </section>

      {/* Instinct WhatsApp Cheat Sheet */}
      <section className="bento-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Sparkles className="h-4 w-4 text-sky-400" />
          Comandos prontos pro Instinct (WhatsApp)
        </h3>
        <p className="mt-1 text-xs text-zinc-400">
          Conecte sua planilha e o repo{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5">
            guiguibasz/forja-guiguibasz
          </code>{" "}
          no Instinct para ele ler o guia{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5">
            INSTINCT_INTEGRATION.md
          </code>
          .
        </p>

        <div className="mt-3 space-y-2.5">
          {INSTINCT_WHATSAPP_EXAMPLES.map((ex, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-white/[0.07] bg-black/45 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                  <MessageCircle className="h-3.5 w-3.5" />
                  {ex.title}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(ex.prompt);
                    setCopiedIdx(idx);
                    setTimeout(() => setCopiedIdx(null), 1800);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-zinc-200"
                >
                  {copiedIdx === idx ? (
                    <Check className="h-3 w-3 text-[#d4ff33]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedIdx === idx ? "Copiado" : "Copiar"}
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                “{ex.prompt}”
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Workout Preferences (clear explanation of auto rest timer) */}
      <section className="bento-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Timer className="h-4 w-4 text-[#ff8a3d]" />
          Preferências do Treino
        </h3>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-black/45 p-3.5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white">
              Timer de descanso automático
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              Inicia a contagem regressiva sozinho assim que você marca ✓ em uma
              série.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateSyncConfig({
                autoRestTimer: state.syncConfig.autoRestTimer === false,
              })
            }
            className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-bold transition ${
              state.syncConfig.autoRestTimer !== false
                ? "bg-[#d4ff33] text-[#050507]"
                : "border border-white/15 bg-white/[0.06] text-zinc-300"
            }`}
          >
            {state.syncConfig.autoRestTimer !== false
              ? "Ativado"
              : "Desativado"}
          </button>
        </div>
      </section>

      {/* iPhone 17 Pro Install Guide + Backup */}
      <section className="bento-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Smartphone className="h-4 w-4 text-[#d4ff33]" />
          Instalar no iPhone 17 Pro (grátis)
        </h3>
        <ol className="mt-2 space-y-1.5 text-xs text-zinc-300">
          <li>1. Publique o repositório na Vercel (grátis).</li>
          <li>
            2. Abra o link no <strong>Safari</strong> do iPhone.
          </li>
          <li>
            3. Toque em <strong>Compartilhar</strong> →{" "}
            <strong>Adicionar à Tela de Início</strong>.
          </li>
        </ol>

        <button
          type="button"
          onClick={handleDownloadBackup}
          className="mt-3.5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 text-xs font-semibold text-zinc-200 active:scale-98"
        >
          <Download className="h-4 w-4" />
          Baixar Backup Completo (JSON)
        </button>
      </section>
    </div>
  );
}
