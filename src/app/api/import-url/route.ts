import { NextResponse } from "next/server";
import { normalizeGitHubRawUrl } from "@/lib/plan-parser";

const ALLOWED_HOSTS = new Set([
  "raw.githubusercontent.com",
  "gist.githubusercontent.com",
]);

export async function POST(request: Request) {
  try {
    const { url } = (await request.json()) as { url?: string };
    if (!url || !url.trim()) {
      return NextResponse.json(
        { error: "Informe a URL do arquivo no GitHub." },
        { status: 400 }
      );
    }

    const rawUrl = normalizeGitHubRawUrl(url);
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname)) {
      return NextResponse.json(
        {
          error:
            "Por segurança, informe um link do GitHub (github.com/.../blob/... ou raw.githubusercontent.com).",
        },
        { status: 400 }
      );
    }

    const resp = await fetch(rawUrl, { cache: "no-store" });
    if (!resp.ok) {
      return NextResponse.json(
        {
          error: `Não foi possível baixar o arquivo (${resp.status}). Se o repo for privado, cole o JSON/Markdown diretamente aqui.`,
        },
        { status: 400 }
      );
    }

    const content = await resp.text();
    return NextResponse.json({ content, resolvedUrl: rawUrl });
  } catch {
    return NextResponse.json(
      { error: "URL inválida ou inacessível." },
      { status: 400 }
    );
  }
}
