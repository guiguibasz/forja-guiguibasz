"use client";

import React, { useState } from "react";
import {
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";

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
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  const handleCopyAppsScript = async () => {
    try {
      const resp = await fetch("/api/apps-script");
      if (!resp.ok) throw new Error("Falha ao carregar template.");
      const code = await resp.text();
      await navigator.clipboard?.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      alert(
        "Não foi possível copiar automaticamente. Você pode copiar direto de google-apps-script/Code.gs no seu repositório."
      );
    }
  };

  const handleSaveAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    updateSyncConfig({
      mode: appsScriptUrl.trim() ? "apps_script" : "local",
      appsScriptUrl: appsScriptUrl.trim(),
      appsScriptToken: appsScriptToken.trim(),
      githubRepoUrl: githubRepoUrl.trim(),
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2000);
    if (appsScriptUrl.trim() || envAvailability.serviceAccountConfigured) {
      setTimeout(() => {
        syncNow();
      }, 150);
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
      {/* Connection Status */}
      <section className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900 to-sky-950/25 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
              <Cloud className="h-3 w-3" />
              Google Sheets + Instinct
            </span>
            <h2 className="mt-1.5 text-base font-bold text-white">
              Base compartilhada em tempo real
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Você registra no app e o Instinct lê/escreve na mesma planilha
              pelo WhatsApp. Custo R$ 0.
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5">
            <span className="text-[10px] uppercase tracking-wider text-zinc-500">
              Status
            </span>
            <p className="mt-0.5 font-semibold text-zinc-100">
              {remoteConfigured ? "Conectado" : "Só local no iPhone"}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5">
            <span className="text-[10px] uppercase tracking-wider text-zinc-500">
              Fila offline
            </span>
            <p className="mt-0.5 font-semibold text-zinc-100">
              {state.outbox.length} pendência(s)
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => syncNow()}
            disabled={isSyncing}
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 text-xs font-bold text-zinc-950 disabled:opacity-50 active:scale-98"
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
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200"
            >
              Abrir Planilha
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </section>

      {/* 2-minute Google Apps Script setup */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
        <h3 className="text-sm font-bold text-white">
          Conectar Google Sheets em 2 minutos (grátis)
        </h3>
        <ol className="mt-2.5 space-y-2 text-xs text-zinc-300">
          <li>
            1. Crie uma planilha em{" "}
            <a
              href="https://sheets.new"
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 underline"
            >
              sheets.new
            </a>{" "}
            e abra <strong>Extensões → Apps Script</strong>.
          </li>
          <li>
            2. Cole o código da ponte (botão abaixo), troque o{" "}
            <code className="rounded bg-zinc-800 px-1">SYNC_TOKEN</code> e rode{" "}
            <strong>setupSheet</strong> uma vez para criar as 4 abas.
          </li>
          <li>
            3. Clique em <strong>Implantar → App da Web</strong> (Executar como:{" "}
            <em>Eu</em> / Acesso: <em>Qualquer pessoa</em>) e cole a URL{" "}
            <code className="rounded bg-zinc-800 px-1">/exec</code> abaixo.
          </li>
        </ol>

        <button
          type="button"
          onClick={handleCopyAppsScript}
          className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 active:scale-98"
        >
          {copiedCode ? (
            <Check className="h-4 w-4" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          {copiedCode
            ? "Código Code.gs copiado!"
            : "Copiar código Google Apps Script (Code.gs)"}
        </button>

        <form onSubmit={handleSaveAndSync} className="mt-4 space-y-2.5">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              URL do Web App (Apps Script)
            </label>
            <input
              type="url"
              value={appsScriptUrl}
              onChange={(e) => setAppsScriptUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Token Secreto (SYNC_TOKEN)
            </label>
            <input
              type="password"
              value={appsScriptToken}
              onChange={(e) => setAppsScriptToken(e.target.value)}
              placeholder="Seu token configurado no Code.gs"
              className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Seu repositório no GitHub (opcional)
            </label>
            <input
              type="url"
              value={githubRepoUrl}
              onChange={(e) => setGithubRepoUrl(e.target.value)}
              placeholder="https://github.com/seu-usuario/app-treino-academia"
              className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 active:scale-98"
          >
            {savedFlag ? (
              <>
                <Check className="h-4 w-4" />
                Salvo!
              </>
            ) : (
              "Salvar e Conectar"
            )}
          </button>
        </form>
      </section>

      {/* Instinct WhatsApp Cheat Sheet */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-white">
          <Sparkles className="h-4 w-4 text-sky-400" />
          Mensagens prontas pro Instinct (WhatsApp)
        </h3>
        <p className="mt-1 text-xs text-zinc-400">
          Dica: conecte esta mesma planilha e seu repo GitHub no Instinct para
          ele ler o arquivo{" "}
          <code className="rounded bg-zinc-800 px-1">
            INSTINCT_INTEGRATION.md
          </code>
          .
        </p>

        <div className="mt-3 space-y-2.5">
          {INSTINCT_WHATSAPP_EXAMPLES.map((ex, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3"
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
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2 py-1 text-[11px] font-medium text-zinc-200"
                >
                  {copiedIdx === idx ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedIdx === idx ? "Copiado" : "Copiar"}
                </button>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                “{ex.prompt}”
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* iPhone 17 Pro Install Guide + Backup */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-white">
          <Smartphone className="h-4 w-4 text-emerald-400" />
          Instalar no iPhone 17 Pro (grátis, sem expirar)
        </h3>
        <ol className="mt-2 space-y-1.5 text-xs text-zinc-300">
          <li>1. Suba este projeto no GitHub e publique grátis na Vercel.</li>
          <li>
            2. Abra o link da Vercel no <strong>Safari</strong> do iPhone.
          </li>
          <li>
            3. Toque em <strong>Compartilhar (quadrado com seta)</strong> →{" "}
            <strong>Adicionar à Tela de Início</strong>.
          </li>
        </ol>

        <button
          type="button"
          onClick={handleDownloadBackup}
          className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 active:scale-98"
        >
          <Download className="h-4 w-4" />
          Baixar Backup Completo (JSON)
        </button>
      </section>
    </div>
  );
}
