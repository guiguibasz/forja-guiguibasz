import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const doc = searchParams.get("doc") === "catalog" ? "catalog" : "instructions";
  const download = searchParams.get("download") === "1";

  const filePath =
    doc === "catalog"
      ? path.join(
          process.cwd(),
          ".agents",
          "skills",
          "forja-coach",
          "references",
          "FORJA_CATALOGO_E_SCHEMA.md"
        )
      : path.join(process.cwd(), ".agents", "skills", "forja-coach", "SKILL.md");

  const downloadName =
    doc === "catalog" ? "FORJA_CATALOGO_E_SCHEMA.md" : "SKILL.md";

  try {
    const content = await readFile(filePath, "utf8");
    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        ...(download
          ? {
              "Content-Disposition": `attachment; filename="${downloadName}"`,
            }
          : {}),
      },
    });
  } catch {
    return NextResponse.json(
      { error: `Arquivo da skill não encontrado.` },
      { status: 404 }
    );
  }
}
