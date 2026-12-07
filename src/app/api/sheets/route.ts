import { NextResponse } from "next/server";
import {
  pushWithServiceAccount,
  pullWithServiceAccount,
  type ServiceAccountCredentials,
} from "@/lib/google-sheets-server";

function getServiceAccountCredsFromEnv(): ServiceAccountCredentials | null {
  const sheetId = process.env.GOOGLE_SHEET_ID?.trim();
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.trim();
  if (sheetId && clientEmail && privateKey) {
    return { sheetId, clientEmail, privateKey };
  }
  return null;
}

function resolveAppsScriptConfig(body?: {
  appsScriptUrl?: string;
  appsScriptToken?: string;
}) {
  const url =
    body?.appsScriptUrl?.trim() || process.env.APPS_SCRIPT_URL?.trim() || "";
  const token =
    body?.appsScriptToken?.trim() ||
    process.env.APPS_SCRIPT_TOKEN?.trim() ||
    "";
  return { url, token };
}

function validateAppsScriptUrl(url: string) {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("URL do Apps Script inválida.");
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== "script.google.com"
  ) {
    throw new Error(
      "A URL deve começar com https://script.google.com/macros/s/..."
    );
  }
}

export async function GET() {
  const sa = getServiceAccountCredsFromEnv();
  const hasAppsScriptEnv = Boolean(process.env.APPS_SCRIPT_URL?.trim());
  return NextResponse.json({
    serviceAccountConfigured: Boolean(sa),
    appsScriptEnvConfigured: hasAppsScriptEnv,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action: "ping" | "pull" | "push";
      appsScriptUrl?: string;
      appsScriptToken?: string;
      payload?: {
        sets?: Record<string, string | number>[];
        plans?: Record<string, string | number>[];
        metrics?: Record<string, string | number>[];
      };
    };

    const saCreds = getServiceAccountCredsFromEnv();
    const appsScript = resolveAppsScriptConfig(body);

    // Prefer explicit Apps Script URL if user entered one in UI; else fallback to Service Account env.
    if (appsScript.url) {
      validateAppsScriptUrl(appsScript.url);

      const resp = await fetch(appsScript.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "follow",
        body: JSON.stringify({
          action: body.action,
          token: appsScript.token,
          payload: body.payload ?? {},
        }),
      });

      const text = await resp.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(text) as Record<string, unknown>;
      } catch {
        throw new Error(
          `O Apps Script retornou uma resposta inesperada (${resp.status}). Confirme se implantou como "Qualquer pessoa" (Anyone).`
        );
      }

      if (!resp.ok || data.error) {
        throw new Error(
          String(data.error || `Erro no Apps Script (${resp.status})`)
        );
      }
      return NextResponse.json(data);
    }

    if (saCreds) {
      if (body.action === "ping" || body.action === "pull") {
        const pulled = await pullWithServiceAccount(saCreds);
        return NextResponse.json({ ok: true, ...pulled });
      }
      if (body.action === "push") {
        await pushWithServiceAccount(saCreds, {
          sets: body.payload?.sets ?? [],
          plans: body.payload?.plans ?? [],
          metrics: body.payload?.metrics ?? [],
        });
        return NextResponse.json({ ok: true });
      }
    }

    return NextResponse.json(
      {
        error:
          "Nenhuma planilha configurada ainda. Cole a URL do Google Apps Script na aba Conectar ou configure as variáveis no servidor.",
      },
      { status: 400 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao sincronizar planilha.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
