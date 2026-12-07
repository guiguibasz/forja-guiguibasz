"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ClipboardList,
  Cloud,
  CloudOff,
  Dumbbell,
  Home,
  RefreshCw,
  Share,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useWorkoutStore } from "@/context/WorkoutStoreContext";
import { RestTimerBanner } from "@/components/RestTimerBanner";

const NAV_ITEMS = [
  { href: "/", label: "Início", icon: Home },
  { href: "/treino", label: "Treino", icon: Dumbbell },
  { href: "/evolucao", label: "Evolução", icon: Activity },
  { href: "/fichas", label: "Fichas", icon: ClipboardList },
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
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    const dismissed = window.localStorage.getItem("forja-ios-tip-dismissed");
    if (isIos && !isStandalone && !dismissed) {
      setShowIosInstallTip(true);
    }
  }, []);

  const pendingCount = state.outbox.length;

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col bg-[#050507]">
      {/* Subtle atmospheric top ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 mx-auto h-72 max-w-md bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.06)_0%,rgba(5,5,7,0)_72%)]"
      />

      {/* Minimalist Frosted Glass Header */}
      <header className="safe-pt sticky top-0 z-30 bg-[#050507]/75 px-4 pb-3 backdrop-blur-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-white/15 to-white/[0.03] shadow-inner">
              <Dumbbell className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-white">
                Forja
              </p>
              <p className="flex items-center gap-1 text-[11px] text-zinc-400">
                <Zap className="h-3 w-3 text-[#d4ff33]" />
                {!isOnline
                  ? "Offline · salvo no iPhone"
                  : pendingCount > 0
                    ? `${pendingCount} pendência(s) na fila`
                    : remoteConfigured
                      ? "Sheets + Instinct ativos"
                      : "Base local pronta"}
              </p>
            </div>
          </div>

          {/* Circular Glass Sync Button */}
          <button
            type="button"
            onClick={() => syncNow()}
            disabled={isSyncing}
            aria-label="Sincronizar com Google Sheets"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-zinc-200 backdrop-blur-md transition hover:bg-white/10 active:scale-95"
          >
            {isSyncing ? (
              <RefreshCw className="h-4 w-4 animate-spin text-[#d4ff33]" />
            ) : !isOnline ? (
              <CloudOff className="h-4 w-4 text-amber-400" />
            ) : (
              <Cloud className="h-4 w-4" />
            )}

            {/* Status dot like Image 1's notification badge */}
            <span
              className={`absolute right-2 top-2 h-2 w-2 rounded-full ring-2 ring-[#050507] ${
                !isOnline || pendingCount > 0
                  ? "bg-[#ff8a3d]"
                  : remoteConfigured
                    ? "bg-[#2ee59d]"
                    : "bg-zinc-500"
              }`}
            />
          </button>
        </div>

        {(syncMessage || syncError) && (
          <div
            className={`mt-2.5 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs backdrop-blur-xl ${
              syncError
                ? "border-red-500/30 bg-red-500/10 text-red-200"
                : "border-[#2ee59d]/30 bg-[#2ee59d]/10 text-[#a7f3d0]"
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
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl border border-white/12 bg-white/[0.06] px-3.5 py-2 text-xs text-zinc-200 backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <Share className="h-4 w-4 shrink-0 text-[#d4ff33]" />
              <span>
                Instalar no iPhone: toque em <strong>Compartilhar</strong> →{" "}
                <strong>Adicionar à Tela de Início</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowIosInstallTip(false);
                window.localStorage.setItem("forja-ios-tip-dismissed", "1");
              }}
              className="shrink-0 text-zinc-400"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 px-4 pb-36 pt-2">{children}</main>

      {/* Floating Rest Timer */}
      <RestTimerBanner />

      {/* Signature Floating Capsule Pill Dock (inspired by Image 1) */}
      <div className="safe-pb pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-md justify-center px-4">
        <nav
          aria-label="Navegação principal"
          className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/12 bg-[#12141a]/88 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                className={`flex h-10 items-center rounded-full transition-all duration-200 active:scale-95 ${
                  active
                    ? "gap-2 bg-[#050507] pl-3.5 pr-1.5 text-white ring-1 ring-white/12"
                    : "w-10 justify-center bg-white/[0.05] text-zinc-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {active ? (
                  <>
                    <span className="text-xs font-semibold tracking-tight">
                      {label}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#050507] shadow-sm">
                      <Icon className="h-3.5 w-3.5" strokeWidth={2.3} />
                    </span>
                  </>
                ) : (
                  <Icon className="h-4 w-4" strokeWidth={1.9} />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
