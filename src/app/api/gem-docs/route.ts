import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const doc = searchParams.get("doc") === "catalog" ? "catalog" : "instructions";
  const fileName =
    doc === "catalog" ? "FORJA_CATALOGO_E_SCHEMA.md" : "GEM_INSTRUCOES.md";

  try {
    const filePath = path.join(process.cwd(), "docs", "gem", fileName);
    const content = await readFile(filePath, "utf8");
    return new NextResponse(content, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch {
    return NextResponse.json(
      { error: `Arquivo docs/gem/${fileName} não encontrado.` },
      { status: 404 }
    );
  }
}
