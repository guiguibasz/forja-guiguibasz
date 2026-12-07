"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  Cloud,
  CloudOff,
  Dumbbell,
  RefreshCw,
  Share,
  Sparkles,
  X,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { RestTimerBanner } from "@/components/RestTimerBanner";

const NAV_ITEMS = [
  { href: "/", label: "Treinar", icon: Dumbbell },
  { href: "/fichas", label: "Fichas", icon: ClipboardList },
  { href: "/evolucao", label: "Evolução", icon: BarChart3 },
  { href: "/conectar", label: "Instinct", icon: Sparkles },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    isOnline,
    isSyncing,
    syncMessage,
    syncError,
    remoteConfigured,
    syncNow,
    clearSyncFeedback,
  } = useWorkoutStore();

  const [showIosInstallTip, setShowIosInstallTip] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const dismissed = window.localStorage.getItem("forja-ios-tip-dismissed");
    if (isIos && !isStandalone && !dismissed) {
      setShowIosInstallTip(true);
    }
  }, []);

  const pendingCount = state.outbox.length;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-zinc-950">
      {/* Sticky iOS-friendly Header */}
      <header className="safe-pt sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 px-4 pb-2.5 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">
                Forja Treino
              </h1>
              <p className="text-[11px] text-zinc-400">
                {!isOnline
                  ? "Modo offline · salvo no iPhone"
                  : pendingCount > 0
                    ? `${pendingCount} pendência(s) para planilha`
                    : remoteConfigured
                      ? "Sheets conectado"
                      : "Modo local (sem planilha)"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => syncNow()}
            disabled={isSyncing}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
              !isOnline
                ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                : pendingCount > 0
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                  : remoteConfigured
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300"
            }`}
          >
            {isSyncing ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : !isOnline ? (
              <CloudOff className="h-3.5 w-3.5" />
            ) : (
              <Cloud className="h-3.5 w-3.5" />
            )}
            <span>{isSyncing ? "Sync..." : "Sync"}</span>
          </button>
        </div>

        {(syncMessage || syncError) && (
          <div
            className={`mt-2 flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs ${
              syncError
                ? "bg-red-500/15 text-red-300"
                : "bg-emerald-500/15 text-emerald-300"
            }`}
          >
            <span>{syncError || syncMessage}</span>
            <button
              type="button"
              onClick={clearSyncFeedback}
              className="shrink-0 opacity-75 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {showIosInstallTip && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
            <div className="flex items-center gap-2">
              <Share className="h-4 w-4 shrink-0 text-sky-400" />
              <span>
                Para instalar grátis no iPhone: toque em{" "}
                <strong>Compartilhar</strong> e{" "}
                <strong>Adicionar à Tela de Início</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowIosInstallTip(false);
                window.localStorage.setItem("forja-ios-tip-dismissed", "1");
              }}
              className="shrink-0 text-sky-300"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pb-32 pt-4">{children}</main>

      {/* Floating Rest Timer */}
      <RestTimerBanner />

      {/* Bottom Tab Bar (Thumb-reachable on iPhone 17 Pro) */}
      <nav className="safe-pb fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-zinc-800/80 bg-zinc-950/95 px-2 pt-1.5 backdrop-blur-xl">
        <div className="grid grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition ${
                  active
                    ? "bg-emerald-500/12 text-emerald-400"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
